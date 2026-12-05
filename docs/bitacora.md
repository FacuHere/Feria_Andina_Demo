# Bitácora integrada de decisiones · Feria Andina

> Este documento consolida las decisiones técnicas de los Módulos 2 a 5. No reemplaza las bitácoras por módulo: las resume, las conecta con el código real y deja explícitas las decisiones aceptadas, las descartadas y la deuda técnica.
>
> Fuentes: `docs/bitacora-m2.md`, `docs/bitacora-m3.md`, `docs/bitacora-m4.md`, `docs/bitacora-m5.md`, el código de `api/` y `web/`, los tests y la reflexión de la entrega del Módulo 4.

## 1. Método de trabajo

- **Herramientas:** Codex en el diseño de la API (M2) y OpenCode con DeepSeek 4.1 Flash en la implementación y revisión (M3). Las decisiones posteriores se validaron contra el código y los tests, no contra la respuesta del modelo.
- **Regla de evidencia:** una decisión se considera aceptada solo si está implementada, tiene tests o una verificación reproducible, y no contradice `AGENTS.md`.
- **Revisión humana:** el equipo definió el alcance, aprobó el modelo de datos, auditó la seguridad y aceptó o rechazó cada propuesta. La IA generó borradores y código; no tuvo autoridad para mergear ni desplegar.
- **Formato:** cada decisión se registra como un ADR breve (contexto, decisión, alternativas, consecuencias y evidencia).

## 2. Resumen de decisiones

| ID | Decisión | Estado | Evidencia principal |
|---|---|---|---|
| ADR-01 | Transacción SQL con bloqueo `SELECT ... FOR UPDATE ORDER BY id` | ✅ Aceptada | `api/src/pedidos/pedidos.repositorio.ts`, `pedidos.servicio.ts` |
| ADR-02 | Auditoría OWASP A01/BOLA con `x-cooperativa-id` y respuestas 401/403 | ✅ Aceptada con limitación | `api/src/seguridad.ts`, tests de control de acceso |
| ADR-03 | Refactor en dos capas: `conTransaccion` + repositorio de datos | ✅ Aceptada | `api/src/db.ts`, `pedidos.repositorio.ts`; commits `ed38cba`, `48557ed` |
| ADR-04 | SQL siempre parametrizado y validación explícita de enteros | ✅ Aceptada | `productos.servicio.ts`, `pedidos.reglas.ts`, `seguridad.ts` |
| ADR-05 | Estado asíncrono centralizado en Redux Toolkit | ✅ Aceptada | `web/src/catalogo/catalogoSlice.ts`, `web/src/carrito/carritoSlice.ts` |
| ADR-06 | CI en GitHub Actions con permisos mínimos y triggers explícitos | ✅ Aceptada | `.github/workflows/ci.yml`, corridas del PR #1 |
| ADR-07 | Carrito en Redux y confirmación contra `POST /pedidos` | ✅ Aceptada | `web/src/carrito/`, `Carrito.test.tsx` |
| DEC-01 | Reintento automático de conexión a la base de datos en la API | ❌ Descartada | Decisión de alcance del M4 |
| DEC-02 | Reintento automático de pago con pasarela externa | ❌ Descartada | `docs/bitacora-m4.md` |
| DEC-03 | Confiar en el `cooperativaId` enviado por el cliente | ❌ Descartada | Auditoría A01; `pedidos.routes.ts` |
| DEC-04 | Manejar el error del catálogo con `useState` local | ❌ Descartada | `docs/bitacora-m3.md` |
| DEC-05 | Quitar el `try/catch` de handlers `async` | ❌ Descartada | Express 4 no captura rechazos async |
| DEC-06 | Devolver el error crudo de PostgreSQL al cliente | ❌ Descartada | Respuestas 500 genéricas |
| DEC-07 | Merge y deploy automáticos | ❌ Descartada | Revisión humana obligatoria |

## 3. ADR-01 · Transacción y bloqueo de stock

### Contexto

Dos pedidos concurrentes pueden leer el mismo stock y vender la misma última unidad si la verificación y el descuento no son atómicos. Un `SELECT` seguido de un `UPDATE` sin bloqueo deja una ventana de carrera.

### Decisión

Toda la creación del pedido se ejecuta dentro de una transacción y los productos se bloquean con `FOR UPDATE`, ordenados por `id`:

```sql
SELECT id, cooperativa_id, stock
FROM productos
WHERE id = ANY($1::int[])
ORDER BY id
FOR UPDATE;
```

El orden por `id` hace que dos transacciones que bloquean varios productos adquieran los locks en el mismo orden, reduciendo el riesgo de interbloqueo. La validación de stock y el descuento ocurren dentro de la misma transacción: si algo falla, se hace `ROLLBACK`.

### Implementación

- `conTransaccion` en `api/src/db.ts` centraliza `BEGIN → COMMIT/ROLLBACK → release`.
- `bloquearProductos` en `api/src/pedidos/pedidos.repositorio.ts` ejecuta el `SELECT ... FOR UPDATE`.
- `crearPedido` en `api/src/pedidos/pedidos.servicio.ts` orquesta existencia de cooperativa, bloqueo, validación, inserción y descuento.
- `insertarItemsYDescontarStock` usa `unnest` para insertar ítems y descontar stock en dos consultas en lote.

### Alternativas consideradas

| Alternativa | Veredicto | Motivo |
|---|---|---|
| Verificar stock y luego actualizar sin lock | ❌ Descartada | Deja una carrera entre dos pedidos concurrentes |
| Nivel de aislamiento `SERIALIZABLE` para todo | ⚠️ No elegida | Más contención y reintentos; el bloqueo explícito es suficiente para este alcance |
| Mutex en memoria de Node | ❌ Descartada | No funciona con múltiples instancias ni con varios procesos |
| Bloquear sin `ORDER BY id` | ❌ Descartada | Dos transacciones podrían bloquear filas en orden distinto y provocar deadlocks |

### Consecuencias

- La transacción mantiene locks mientras valida e inserta; conviene que sea corta y sin llamadas externas.
- Los tests de API mockean `pg`, por lo que la concurrencia real se verificó a nivel de reglas y con la base local en la prueba manual del M4.
- El stock nunca queda negativo por la aplicación; además, el esquema tiene `CHECK (stock >= 0)`.

### Evidencia

- `api/src/db.ts`
- `api/src/pedidos/pedidos.repositorio.ts`
- `api/src/pedidos/pedidos.servicio.ts`
- `api/src/pedidos/pedidos.reglas.test.ts` (límite exacto, una unidad de más y producto repetido)
- `docs/bitacora-m4.md`

## 4. ADR-02 · OWASP A01 (BOLA/IDOR) y `x-cooperativa-id`

### Contexto

`POST /pedidos` recibe un `cooperativaId` en el cuerpo. Si la API confía en ese valor, un cliente puede crear un pedido a nombre de otra cooperativa. Es un caso de **Broken Access Control**, variante **BOLA/IDOR** (CWE-639): el objeto se identifica por un ID controlado por el cliente y no se verifica su propiedad.

### Decisión

1. La identidad se toma de la cabecera `x-cooperativa-id`.
2. `requerirCooperativaAutenticada` valida que sea un entero positivo; si falta o es inválida, responde **401**.
3. `autorizarCooperativa` compara la identidad autenticada con el `cooperativaId` del cuerpo; si no coincide, responde **403**.
4. El servicio recibe el ID autenticado, no el ID arbitrario del cliente.
5. Los productos del pedido también deben pertenecer a esa cooperativa; si no, se responde **400** por validación de negocio.

```ts
const cooperativaId = leerEnteroPositivo(req.header(CABECERA_COOPERATIVA));

if (cooperativaId === null) {
  res.status(401).json({ error: "Cooperativa no autenticada" });
  return;
}

res.locals.cooperativaId = cooperativaId;
```

```ts
if (cooperativaSolicitada !== cooperativaAutenticada) {
  res.status(403).json({
    error: "No autorizado para operar sobre otra cooperativa",
  });
  return false;
}
```

### Por qué 401 y 403

- **401:** no hay identidad o la identidad es inválida; el servidor no sabe quién es el solicitante.
- **403:** la identidad es válida, pero no tiene permiso sobre el recurso solicitado.

### Limitación explícita

`x-cooperativa-id` es un **stub de identidad para el ejercicio**. En producción debe provenir de un JWT o de una sesión validada por un middleware de autenticación. Nunca se debe confiar en una cabecera que el cliente elige libremente.

### Evidencia

- `api/src/seguridad.ts`
- `api/src/pedidos/pedidos.routes.ts`
- `api/src/pedidos/pedidos.test.ts`: 401 sin cabecera, 401 con identidad inválida y 403 con identidad `3` y cuerpo `99`.
- Commit `91742e4`.
- `docs/bitacora-m4.md`.

## 5. ADR-03 · Refactor en dos capas

### Contexto

La primera versión del servicio de pedidos mezclaba:

- el ciclo `BEGIN`/`COMMIT`/`ROLLBACK`/`release`;
- las consultas SQL y el mapeo de filas;
- las reglas de negocio;
- la inserción de ítems y el descuento de stock con consultas por producto (N+1).

Eso hacía difícil testear las reglas sin base y repetía boilerplate en cada operación.

### Decisión

Separar en dos capas de infraestructura, además de las reglas puras y el servicio:

1. **`conTransaccion`** (`api/src/db.ts`): encapsula el ciclo de vida de la transacción y conserva el error original si el rollback también falla.
2. **Repositorio de datos** (`api/src/pedidos/pedidos.repositorio.ts`): encapsula `existeCooperativa`, `bloquearProductos`, `insertarPedido` e `insertarItemsYDescontarStock`.

Las reglas puras quedan en `pedidos.reglas.ts` y el servicio en `pedidos.servicio.ts` solo orquesta.

### Antes / después

| Antes | Después |
|---|---|
| `BEGIN`/`COMMIT`/`ROLLBACK` repetido en el servicio | `conTransaccion` centralizado |
| SQL y mapeo de filas mezclados con reglas | Repositorio dedicado |
| Dos consultas por producto para ítems y stock | Dos consultas en lote con `unnest` |
| Tests de reglas acoplados a la infraestructura | Reglas puras testeables sin `pg` |

### Consecuencias

- Más archivos y una indirección adicional, pero responsabilidades claras.
- El servicio se lee como una secuencia de negocio.
- La suite se ejecutó después de cada refactor y quedó en verde.
- El repositorio normaliza los tipos que `pg` devuelve como `string` (por ejemplo, `NUMERIC`) a `number` en un solo lugar.

### Evidencia

- Commits `ed38cba` (`conTransaccion`) y `48557ed` (repositorio).
- `docs/bitacora-m4.md`, sección 2.

## 6. ADR-04 · SQL parametrizado y validación de entrada

### Decisión

- Todas las consultas usan parámetros (`$1`, `$2`, `$3`) o `unnest` con arreglos tipados; no se interpola ningún valor del cliente.
- Los IDs y cantidades se validan como enteros positivos seguros antes de llegar al servicio.
- `leerEnteroPositivo` se centraliza en `api/src/seguridad.ts` para query params y cabeceras; `esEnteroPositivo` se usa en el cuerpo JSON.
- Los errores 500 devuelven un mensaje genérico; el detalle queda en el log.

### Por qué

- Previene inyección SQL (OWASP A03) y confusión de tipos.
- Evita que `parseInt` acepte valores como `12abc` o que un decimal/negativo llegue a la base.
- No expone detalles internos de PostgreSQL al cliente.

### Evidencia

- `api/src/productos/productos.servicio.ts`
- `api/src/pedidos/pedidos.reglas.ts`
- `api/src/seguridad.ts`
- Tests de `GET /productos` y `POST /pedidos` para 400 y 500.

## 7. ADR-05 · Estado asíncrono en Redux

### Contexto

El catálogo tiene estados de carga, éxito y error. La IA propuso resolver el error con `useState` local dentro de `Catalogo.tsx`, lo que dispersaba el estado y dificultaba los tests.

### Decisión

Centralizar el estado en el slice `catalogo` con `extraReducers` para `pending`, `fulfilled` y `rejected`. El componente consume el estado con hooks tipados y no maneja la asincronía con estado local.

### Consecuencias

- Estado predecible y testeable.
- El carrito sigue el mismo patrón: `estadoEnvio`, `mensajeError` y `pedidoIdRealizado` viven en `carritoSlice`.
- La UI puede mostrar carga, error y éxito sin duplicar lógica.

### Evidencia

- `docs/bitacora-m3.md`, decisión 3.
- `web/src/catalogo/catalogoSlice.ts`
- `web/src/carrito/carritoSlice.ts`
- Tests de `TarjetaProducto` y `Carrito`.

## 8. ADR-06 · CI con permisos mínimos y triggers explícitos

### Decisión

Workflow `.github/workflows/ci.yml` con:

- `pull_request` y `push` hacia `main` y `master`;
- `permissions: contents: read`;
- `actions/checkout@v4`;
- `actions/setup-node@v4` con Node.js 20 y caché de los tres `package-lock.json`;
- `npm ci`, `npm run typecheck` y `npm test`.

### Incidente y corrección

El PR #1 no ejecutó CI al principio porque tenía un conflicto en `README.md`: GitHub no ejecuta workflows en PRs con conflictos. Se fusionó `main`, se resolvió el README y se ampliaron los triggers. La primera corrida posterior fue verde; después se generó un fallo controlado y su revert para demostrar que el pipeline detecta regresiones.

### Evidencia

- `.github/workflows/ci.yml`
- Corrida roja: [47462498208](https://github.com/FacuHere/Feria_Andina_Demo/actions/runs/47462498208)
- Corrida verde: [47462604272](https://github.com/FacuHere/Feria_Andina_Demo/actions/runs/47462604272)
- `docs/bitacora-m5.md`

## 9. ADR-07 · Carrito y confirmación de pedido

### Decisión

- El carrito vive en `web/src/carrito/carritoSlice.ts`.
- `agregarAlCarrito` ignora productos sin stock y respeta el máximo disponible.
- `confirmarPedido` envía `POST /pedidos` con `x-cooperativa-id` y el cuerpo `{ cooperativaId, items }`.
- Si la API responde 409, muestra un mensaje de stock; si falla, conserva el carrito; si crea el pedido, lo vacía y muestra el ID.
- La cooperativa de la demo es la `1` (`App.tsx`); no hay login.

### Evidencia

- `web/src/carrito/Carrito.tsx`
- `web/src/carrito/carritoSlice.ts`
- `web/src/carrito/Carrito.test.tsx`
- `web/src/carrito/carritoSlice.test.ts`
- `web/src/carrito/calcularTotal.test.ts`

## 10. Decisiones descartadas

| Decisión | Por qué se descartó | Qué se hizo en su lugar |
|---|---|---|
| **Reintento automático de conexión a la base de datos en la API** | Oculta fallos transitorios, agrega backoff, estado y complejidad fuera del MVP; si la base no está, conviene fallar rápido y ver el error | Responder 500 genérico, registrar el detalle y documentar que Docker/PostgreSQL deben estar arriba |
| Reintento automático de pago con pasarela externa | Fuera del alcance del MVP | No se implementó pasarela de pago |
| Confiar en el `cooperativaId` del cuerpo | Es BOLA/IDOR: el cliente puede elegir otra cooperativa | Middleware `x-cooperativa-id` + comparación 403 |
| `useState` local para el error del catálogo | Viola la centralización de Redux y duplica estados | `extraReducers` en `catalogoSlice` |
| Quitar el `try/catch` de handlers `async` | Express 4 no captura rechazos de promesas; la petición quedaría colgada | `try/catch` + respuesta 500 genérica |
| Devolver el error crudo de PostgreSQL | Expone detalles internos y facilita enumeración | Mensaje genérico + `console.error` |
| Merge y deploy automáticos | La revisión humana es obligatoria y el deploy está fuera del alcance | PR revisado y merge manual |
| `FOR UPDATE` sin `ORDER BY id` | Puede provocar deadlocks entre transacciones | Orden explícito por `id` |
| Autenticación completa con login | Fuera del alcance de la demo | Stub `x-cooperativa-id` documentado como limitación |

## 11. Deuda técnica y puntos no resueltos

| Punto | Estado | Impacto | Decisión |
|---|---|---|---|
| `GET /pedidos/:id` | No implementado | No se puede consultar un pedido por ID | Implementar si la rúbrica lo exige; contrato en `docs/api-pedidos.md` |
| `PATCH /pedidos/:id/estado` | No implementado | No se puede pasar un pedido a `preparado` | Implementar si la rúbrica lo exige |
| Autenticación real | Stub | `x-cooperativa-id` no es seguro en producción | Reemplazar por JWT o sesión validada |
| `GET /` o `/health` | No implementado | La raíz devuelve 404 y parece que no hay rutas | Agregar un índice de endpoints o healthcheck |
| `imagen_url` | Parcial | La web no muestra imágenes del seed | Incluir el campo en la consulta, el tipo y la tarjeta |
| pgAdmin + Compose | Manual | La configuración no es reproducible | Agregar `docker-compose.yml` con red propia o documentar el paso a paso |
| Base de demo | Puede tener pedidos de prueba | El stock no coincide con el seed | Ejecutar `schema.sql` + `seed.sql` antes de presentar |
| PR #1 | Abierto | `main` no tiene la última versión | Revisar y mergear |
| Cobertura de líneas | No medida | No hay reporte de cobertura | Agregar `@vitest/coverage-v8` si se necesita evidencia cuantitativa |

## 12. Verificación reproducible

```text
npm run check
  → typecheck API + web: OK
  → API: 24/24 tests
  → Web: 34/34 tests

npm run verify
  → mismo flujo (alias histórico): OK

npm audit --omit=dev
  → 0 vulnerabilities en api y web (verificado en M4/M5)
```

La verificación de CI se puede reproducir en GitHub Actions. Las corridas documentadas son:

- ❌ [47462498208](https://github.com/FacuHere/Feria_Andina_Demo/actions/runs/47462498208) — fallo controlado, commit `73f86e8`.
- ✅ [47462604272](https://github.com/FacuHere/Feria_Andina_Demo/actions/runs/47462604272) — revert, commit `e51af54`.

## 13. Lecciones aprendidas

1. **La IA acelera, pero no reemplaza la auditoría de seguridad.** El caso BOLA no lo detectó la IA de forma autónoma; apareció al revisar OWASP A01.
2. **Los tests son el contrato.** Un cambio de expectativa de `201` a `200` hizo fallar el pipeline y demostró que la verificación funciona.
3. **Las decisiones de alcance también son decisiones técnicas.** Descartar reintentos y login completo evitó complejidad que no aportaba al MVP.
4. **La documentación debe distinguir lo implementado de lo propuesto.** `docs/api-pedidos.md` diseña tres endpoints, pero el código solo implementa dos.
5. **El fallo rápido es mejor que el reintento silencioso.** Si PostgreSQL no está, la API debe responder 500 y dejar el detalle en el log, no ocultar el problema.
