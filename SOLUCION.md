# Solución — Mini Inbox

Cada error y la funcionalidad nueva están en commits separados en la rama `solucion`.

## Errores

### Error 1 — "La bandeja está desordenada"

- **Síntoma:** las conversaciones no salían de la más reciente a la más antigua. Aparecían arriba conversaciones de hace semanas y una de 2025. El test `GET /api/conversations` fallaba.
- **Cómo lo encontré:** corrí `bun run test`. El test mostraba `c3` (28/10/2026) y `c5` (15/12/2025) por encima de conversaciones de noviembre de 2026. Revisé `conversations/sort.ts` y vi que ordenaba con `localeCompare` sobre `lastMessageAt`.
- **Causa raíz:** las fechas llegan como **texto** `dd/mm/yyyy HH:mm`, y `localeCompare` compara texto carácter por carácter. Como el texto empieza por el día, `"28/10/2026"` queda "mayor" que `"18/11/2026"`. El día pesa más que el mes y el año.
- **Cómo lo corregí y por qué así:**
  - Agregué `parseProviderDate` en `apps/api/src/lib/dates.ts`, junto a `formatProviderDate`, para que todo lo de este formato viva en un solo lugar. La función convierte el texto a un `Date` real en hora de Colombia (`-05:00`; Colombia no tiene horario de verano) y lanza un error si el formato no coincide, para no ordenar en silencio con datos corruptos.
  - `sortByLastMessage` ahora ordena por milisegundos (`getTime()`).
  - No cambié el formato de las fechas que devuelve la API. El enunciado dice que así llegan del proveedor y el frontend las muestra tal cual, así que cambiarlo habría afectado más partes de las necesarias.
  - Agregué `lib/dates.test.ts` con casos que fallarían con la comparación de texto.
- **Problema relacionado que también corregí:** `formatProviderDate` usaba la zona horaria **del servidor** (`getHours()`). En un servidor en UTC, lo normal en la nube, los mensajes nuevos quedarían con 5 horas de diferencia frente a los del proveedor, que vienen en hora de Colombia, y la bandeja se volvería a desordenar. Ahora se formatea explícitamente en `America/Bogota` con `Intl.DateTimeFormat`. Lo verifiqué corriendo los tests con `TZ=UTC`, `TZ=America/Bogota` y `TZ=Asia/Tokyo`.

### Error 2 — "Respondo y la bandeja no se actualiza"

- **Síntoma:** al responder, el mensaje aparecía en el chat, pero la lista de la izquierda seguía mostrando el mensaje anterior hasta recargar la página.
- **Cómo lo encontré:** el chat sí se actualizaba y la lista no, así que revisé qué queries refresca `useSendMessage` (`apps/web/src/hooks/messages.ts`) y las comparé con la llave que usa `useConversations`.
- **Causa raíz:** después de enviar, se invalidaba la llave `['conversation']`, en **singular**. La bandeja usa `['conversations']`, en plural. Como ninguna query tiene la llave `['conversation']`, la invalidación no hacía nada.
- **Cómo lo corregí y por qué así:** reemplacé las dos invalidaciones por una sola: `invalidateQueries({ queryKey: ['conversations'] })`. TanStack Query compara llaves **por prefijo**, así que esa única llamada refresca la bandeja (`['conversations']`), el detalle (`['conversations', id]`) y los mensajes (`['conversations', id, 'messages']`). Es más simple y no depende de repetir cada llave a mano.

### Error 3 — "No me deja crear conversaciones"

- **Síntoma:** al crear una conversación con el número tal como lo dan (`+57 300 123 4567`), salía "Número de celular inválido".
- **Cómo lo encontré:** el mensaje de error viene de `phoneSchema` en `packages/types/src/conversation.ts`, que usan tanto el formulario como la API.
- **Causa raíz:** la regla era `/^3\d{9}$/`, que solo acepta 10 dígitos pegados. Además, los datos del proveedor guardan los números como `+573001234567`, así que incluso cuando se aceptaba un número nuevo, quedaba en un formato distinto al de los existentes.
- **Cómo lo corregí y por qué así:** el esquema ahora hace tres pasos con Zod:
  1. **Limpia** (`transform`): quita espacios, guiones y paréntesis, y el indicativo `+57`/`57`.
  2. **Valida** (`pipe` + `regex`): 10 dígitos que empiezan por 3.
  3. **Normaliza** (`transform`): guarda siempre `+57XXXXXXXXXX`, igual que los datos existentes.

  Lo cambié en `packages/types` porque es el esquema compartido: el formulario y la API quedan validando exactamente igual. Agregué tests del endpoint con formatos válidos e inválidos (por ejemplo `+1 300…` o números que empiezan por 2).

## Nueva funcionalidad — Conversaciones abiertas / resueltas

- **Qué hice:**
  - **Tipos (`packages/types`):** `conversationStatusSchema = z.enum(['open', 'resolved'])` y el campo `status` en la conversación. También `conversationFilterSchema` (`open | resolved | all`), el esquema del query string del listado y el del body para cambiar el estado.
  - **API:**
    - Las conversaciones nuevas se crean con `status: 'open'`.
    - `PATCH /api/conversations/:id` con body `{ status }`: valida con Zod (400 si es inválido) y responde 404 si la conversación no existe, igual que los endpoints existentes.
    - `GET /api/conversations?status=open|resolved|all`: valida el filtro (400 si es inválido) y mantiene el orden por fecha.
    - En los datos de ejemplo dejé `c5`, la de 2025, como resuelta para tener un caso de cada estado.
  - **Web:**
    - En el detalle, una etiqueta con el estado y un botón "Marcar como resuelta" / "Reabrir".
    - En la bandeja, un filtro Abiertas / Resueltas / Todas.
    - El filtro se guarda en la URL (`?estado=resolved`), así que se mantiene al recargar.
  - **Tests:**
    - Conversación nueva abierta.
    - Filtro por estado y orden.
    - Resolver y reabrir.
    - Estado inválido, filtro inválido y 404.
  - También probé el flujo completo en el navegador: filtrar, resolver, recargar, responder y crear con `+57 300 123 4567`.
- **Decisiones que tomé y alternativas que descarté (y por qué):**
  - **`z.enum(['open', 'resolved'])` en vez de un booleano `resolved`:** es más explícito y se puede extender (por ejemplo, agregar "pendiente") sin cambiar el modelo. Al estar en `packages/types`, la API y la web comparten la misma definición.
  - **Filtrar en la API y no en el navegador:** con pocas conversaciones daría igual, pero en una bandeja real no tiene sentido descargar todas para esconder la mitad. El filtro forma parte de la llave de TanStack Query (`['conversations', { status }]`): cada filtro tiene su caché y todos cuelgan de `['conversations']`, así que se invalidan juntos al responder o cambiar el estado.
  - **`PATCH /:id` en vez de endpoints `/resolve` y `/reopen`:** es una actualización parcial de la conversación. Un solo endpoint validado con Zod cubre ambos casos y sirve para futuros estados.
  - **Sin `status` en el listado se devuelven todas (`all`):** así no se rompe a quien ya consumía `GET /api/conversations`. El test original sigue pasando sin cambios.
  - **Filtro guardado en la URL en vez de `localStorage`:** sobrevive a la recarga igual que `localStorage`, pero además se puede compartir o guardar como favorito, y cada pestaña puede tener su propio filtro. Al leerlo se valida con el mismo esquema de Zod; si el valor no es válido, se usa el filtro por defecto.
  - **Filtro por defecto "Abiertas":** la historia de usuario dice "enfocarme en lo que falta por atender".
  - **Responder a una conversación resuelta no la reabre automáticamente:** el criterio pide que reabrir sea una acción del agente. Lo dejo como mejora posible (ver abajo).
- **Qué haría diferente con más tiempo:**
  - Reabrir automáticamente una conversación resuelta cuando el **contacto** escribe de nuevo, que es lo que pasaría con un webhook de WhatsApp.
  - Centralizar las llaves de TanStack Query en un objeto (`queryKeys.conversations.list(status)`, etc.), para que no se repita un error como el del Error 2.
  - Actualización optimista al resolver o reabrir, para que la interfaz responda sin esperar a la API.
  - Tests del frontend (Vitest + Testing Library) para el filtro y el botón.
  - Mostrar en la bandeja un contador de conversaciones abiertas.

## Documentación que consulté

- TanStack Query — Query Invalidation: https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation
- TanStack Query — Query Keys: https://tanstack.com/query/latest/docs/framework/react/guides/query-keys
- Zod — Transforms y Pipes: https://zod.dev/api#transforms
- Fastify — Routes: https://fastify.dev/docs/latest/Reference/Routes/
- MDN — `Intl.DateTimeFormat.prototype.formatToParts`: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/formatToParts
- MDN — `URLSearchParams`: https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams
- MDN — `History.replaceState`: https://developer.mozilla.org/en-US/docs/Web/API/History/replaceState
- React — Rules of Hooks: https://react.dev/reference/rules/rules-of-hooks
- Vitest — `test.each`: https://vitest.dev/api/#test-each

## Uso de IA

- **Herramienta(s):** Claude (Anthropic), usado como agente con acceso a una terminal y a este repositorio.
- **Para qué la usé:** resolví la prueba con un flujo de trabajo con IA en el que mi papel fue analizar, decidir y delegar, y el de Claude fue ejecutar:
  1. **Análisis y plan (con Claude como apoyo):** revisé el enunciado y el código, identifiqué las causas de los errores y definí el plan de la funcionalidad nueva, con estas decisiones:
     - filtrar en la API;
     - `PATCH` para cambiar el estado;
     - el filtro guardado en la URL;
     - "Abiertas" como filtro por defecto.

     Lo revisé y aprobé antes de ejecutar.

  2. **Ejecución delegada:** creé este repositorio, autoricé el acceso y le encargué a Claude implementar el plan con estas reglas:
     - un commit pequeño por error y por parte de la funcionalidad;
     - tests para cada cambio;
     - verificación con `test`, `check-types`, `lint` y `fmt`;
     - prueba del flujo en un navegador;
     - Pull Request de `solucion` hacia `main`.
  3. **Control y transparencia:** revisé el resultado y pedí que el uso de la IA quedara declarado de forma explícita. Por eso los commits llevan a Claude como coautor y este documento describe el proceso tal como fue.
