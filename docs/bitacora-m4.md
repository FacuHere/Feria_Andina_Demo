# Bitácora M4 · Calidad antes del deploy

## 1. Tests

- **Regla elegida:** validaciones de stock y creación de pedidos en `POST /pedidos`.
- **Casos borde cubiertos:**
  - ✅ *Validado*: cantidad igual a 0, negativa, nula o no entera; se rechaza con `400` (`api/src/pedidos/pedidos.reglas.test.ts`).
  - ✅ *Validado*: pedido sin ítems o con `cooperativaId` faltante/inválido; se rechaza con `400`.
  - ✅ *Validado*: pedido con el stock exacto; se acepta y el stock queda en 0.
  - ✅ *Validado*: pedido una unidad por encima del stock; se rechaza con `409`.
  - ✅ *Validado*: producto repetido en varios ítems; se suma la cantidad y se valida el total.
  - ✅ *Validado*: producto de otra cooperativa; se rechaza con `400`.
  - ✅ *Validado*: cooperativa inexistente; se rechaza con `404` (no con `400`).
  - ✅ *Validado*: falla de PostgreSQL; se responde `500` genérico sin filtrar el detalle.
  - ✅ *Validado*: control de acceso; sin identidad `401`, identidad inválida `401` y pedido para otra cooperativa `403`.
- ❌ *Descartado*: reintento automático de pago con pasarela externa (fuera del alcance del MVP).
- **Cobertura:** **24 tests de API** y **21 tests de web** en verde con `npm run verify`. No se generó reporte de cobertura de líneas porque `@vitest/coverage-v8` no forma parte de las dependencias del proyecto.

---

## 2. Refactors

| Smell | Archivo | Commit |
|---|---|---|
| Boilerplate de transacción repetido (`BEGIN`/`COMMIT`/`ROLLBACK`/`release`) y `catch` anidado | `api/src/pedidos/pedidos.servicio.ts` | `ed38cba` — `refactor(api): abstraer manejo de transacciones con helper conTransaccion` |
| Consultas SQL, mapeo de filas y escrituras N+1 mezclados con la lógica de negocio | `api/src/pedidos/pedidos.servicio.ts` | `48557ed` — `refactor(api): extraer consultas y escrituras a pedidos.repositorio.ts` |

- **Refactor 1:** `api/src/db.ts` incorpora `conTransaccion`, que centraliza `connect → BEGIN → COMMIT/ROLLBACK → release` y conserva el error original.
- **Refactor 2:** `api/src/pedidos/pedidos.repositorio.ts` encapsula `existeCooperativa`, `bloquearProductos`, `insertarPedido` e `insertarItemsYDescontarStock`. Las escrituras pasaron de 2 consultas por producto a 2 consultas en lote con `unnest`.
- La suite se ejecutó después de cada refactor y quedó en verde en ambos pasos.

---

## 3. Code review (rama `modulo4-calidad`, sin PR abierto)

| Comentario de la IA | Veredicto | Motivo |
|---|---|---|
| Sugiere reemplazar el bucle de escrituras por una operación en lote con `unnest`. | 🟢 Correcto | Elimina el N+1 y reduce las consultas por pedido. Se aplicó en `48557ed`. |
| Sugiere eliminar el `try/catch` del controlador y dejar que Express maneje el error. | 🔴 Incorrecto | Express 4 no captura rechazos de handlers `async`; sin el `try/catch` la petición quedaría colgada en lugar de responder `500`. |
| Sugiere cambiar la firma del handler para retornar `Promise<void>`. | 🟡 Discutible | Es una convención opcional; no altera el comportamiento ni la seguridad. |
| Sugiere confiar en el `cooperativaId` del cuerpo para autorizar. | 🔴 Incorrecto | Es exactamente el BOLA/IDOR detectado en la auditoría A01; la identidad debe venir de la sesión o del token. |

- **Observación propia:** la IA no detectó el control de acceso roto en `POST /pedidos`; se encontró al auditar A01 y se corrigió en `91742e4`.

---

## 4. Seguridad

- **npm audit:** `0 vulnerabilities` en `api` y en `web` (`npm audit --omit=dev`).
- **Vulnerabilidad corregida:** A01:2025 – Broken Access Control, variante BOLA/IDOR (CWE-639) en `POST /pedidos`. El endpoint usaba el `cooperativaId` del cuerpo sin verificar que el solicitante perteneciera a esa cooperativa.
- **Test que lo demuestra:** `api/src/pedidos/pedidos.test.ts`. Sin cabecera `x-cooperativa-id` devuelve `401`; con identidad inválida devuelve `401`; con identidad `3` y cuerpo `cooperativaId: 99` devuelve `403`. Antes del fix los tres casos devolvían `201`.
- **Fix:** `api/src/seguridad.ts` agrega `requerirCooperativaAutenticada`, `autorizarCooperativa` y `obtenerCooperativaAutenticada`; `pedidos.routes.ts` aplica el middleware y el servicio recibe el ID autenticado. Commit `91742e4`.
- **Limitación:** `x-cooperativa-id` es un stub de identidad para el ejercicio. En producción debe provenir de un JWT o de una sesión validada, nunca de una cabecera elegida por el cliente.

---

## 5. Commits de la entrega

| Hash | Mensaje |
|---|---|
| `eda8aa6` | `feat(m3): agrega endpoint GET /productos, catalogo redux, tests y bitacora m3` |
| `628a4b0` | `feat(m4): agrega POST /pedidos con validacion transaccional y tests de casos borde` |
| `91742e4` | `security(m4): implementar middleware de autorizacion BOLA/OWASP A01 y tests 401/403` |
| `ed38cba` | `refactor(api): abstraer manejo de transacciones con helper conTransaccion` |
| `48557ed` | `refactor(api): extraer consultas y escrituras a pedidos.repositorio.ts` |
| `2421424` | `docs(m4): agregar bitacora de calidad, refactoring y seguridad m4` |

> La corrección de esta bitácora se registra en el commit siguiente a `2421424`.
