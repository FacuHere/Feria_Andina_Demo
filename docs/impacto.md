# Impacto del uso de IA · Feria Andina

> Medición cualitativa y estimación de esfuerzo del uso de IA en cinco tareas reales del MVP. Las cifras son **estimaciones del equipo** acordadas para la entrega; no se instrumentó tiempo con una herramienta de telemetría. Se usan para comparar el esfuerzo relativo, no como métricas de productividad individual.

## 1. Resumen ejecutivo

La IA tuvo un impacto positivo y medible en velocidad, cobertura de tests, consistencia de la documentación y detección de errores, sobre todo en tareas repetitivas o de mucho texto. El mayor valor no estuvo en “escribir código solo”, sino en **generar un primer borrador verificable** que el equipo pudo revisar, corregir y conectar con el resto del sistema.

El límite principal también es claro: la IA puede **omitir una vulnerabilidad**, **inventar imports o parámetros** o **proponer una solución insegura**. Por eso el control humano se mantuvo en la arquitectura, la auditoría de seguridad, la revisión de tests y la aceptación final del PR.

## 2. Método

- **Unidad de análisis:** cinco tareas reales del proyecto, con artefacto y evidencia verificable.
- **Ahorro estimado:** porcentaje de tiempo que el equipo habría necesitado sin IA menos el tiempo asistido, sobre el tiempo sin IA.
- **Retrabajo:** porcentaje adicional de corrección o ajuste atribuible al borrador de IA (mocks, tipos, códigos HTTP, permisos, etc.).
- **Fuente:** bitácoras M2–M5, commits, código, tests y observación del equipo.
- **Advertencia:** los porcentajes no se suman ni se combinan aritméticamente porque las bases de cada estimación no son homogéneas. Además, el retrabajo suele medirse sobre el tiempo asistido, no sobre el tiempo base.

## 3. Matriz de impacto

| # | Tarea real | Artefacto / evidencia | Ahorro estimado | Retrabajo estimado | Lectura |
|---|---|---|---|---|---|
| 1 | Generación de tests de integración para `POST /pedidos` | `api/src/pedidos/pedidos.test.ts`; 24 tests de API | **60%** | **10%** en mocks | Alto: cubre 201, 400, 401, 403, 404, 409 y 500 |
| 2 | Refactorización de la capa de datos y transacciones | `api/src/db.ts`, `pedidos.repositorio.ts`; commits `ed38cba`, `48557ed` | **50%** | **15%** en tipos TS | Medio-alto: menos boilerplate y N+1, más claridad |
| 3 | Redacción de la especificación OpenAPI v3 | `docs/openapi.yaml`; OpenAPI 3.0.3 | **80%** | **5%** en códigos 403 | Muy alto: mucho texto repetitivo y validación de contrato |
| 4 | Creación del workflow de CI en GitHub Actions | `.github/workflows/ci.yml`; corridas roja/verde | **70%** | **20%** en permisos `contents: read` | Alto: automatización repetible y least privilege |
| 5 | Detección y mitigación de BOLA / OWASP A01 | `api/src/seguridad.ts`; commit `91742e4`; tests 401/403 | **75%** | **0%** | Alto, con una salvedad: el hallazgo inicial fue humano |

## 4. Detalle por tarea

### 4.1 Tests de integración para `POST /pedidos`

**Contexto.** El endpoint tiene muchos caminos: cuerpo inválido, falta de identidad, identidad de otra cooperativa, cooperativa inexistente, producto inexistente, stock insuficiente, producto repetido y error de base. Escribir cada caso con Supertest y mocks de `pg` es repetitivo.

**Qué hizo la IA.** Generó la estructura de los tests, los cuerpos de ejemplo, los mocks de consultas y las aserciones de estado y respuesta.

**Qué revisó el humano.** Que los mocks respetaran la forma real de `pg` (`rows`, `rowCount`), que los códigos coincidieran con el contrato y que los casos no se solaparan. También se verificó que un producto repetido sumara cantidades y que el límite exacto de stock fuera aceptado.

**Resultado.** 24 tests de API en verde. El retrabajo del 10% se concentró en ajustar mocks y expectativas, no en reescribir la suite completa.

**Evidencia.** `api/src/pedidos/pedidos.test.ts`, `api/src/pedidos/pedidos.reglas.test.ts`.

### 4.2 Refactorización de la capa de datos y transacciones

**Contexto.** El servicio mezclaba `BEGIN`/`COMMIT`/`ROLLBACK`, SQL, mapeo de filas y reglas. Además, insertaba ítems y descontaba stock con dos consultas por producto.

**Qué hizo la IA.** Propuso extraer `conTransaccion` a `db.ts` y mover las consultas a `pedidos.repositorio.ts`; también propuso reemplazar el bucle por `unnest`.

**Qué revisó el humano.** La semántica de la transacción, el manejo del error original si falla el rollback, los tipos de `PoolClient` y la normalización de `NUMERIC` (que `pg` devuelve como string). El retrabajo del 15% en tipos TS vino de afinar interfaces y casts seguros.

**Resultado.** Menos boilerplate, consultas en lote y tests verdes después de cada paso. El servicio quedó como orquestador y las reglas puras se pueden testear sin base.

**Evidencia.** `api/src/db.ts`, `api/src/pedidos/pedidos.repositorio.ts`, `api/src/pedidos/pedidos.servicio.ts`, `docs/bitacora-m4.md`.

### 4.3 Especificación OpenAPI v3

**Contexto.** Había que documentar parámetros, cuerpos, esquemas y códigos de error para dos endpoints, con ejemplos coherentes con el contrato.

**Qué hizo la IA.** Generó el esqueleto YAML, los esquemas `Producto`, `NuevoPedido`, `ItemPedido`, `PedidoCreado` y `Error`, y las respuestas principales.

**Qué revisó el humano.** Marcó `x-cooperativa-id` como obligatorio, agregó 401/403, corrigió el esquema de `GET /productos` (arreglo plano, no objeto paginado) y documentó que un producto repetido suma cantidades. El retrabajo del 5% se concentró en los códigos 403 y en la descripción de la autorización.

**Resultado.** `docs/openapi.yaml` válido y alineado con los dos endpoints implementados. No documenta `GET /pedidos/:id` ni `PATCH /pedidos/:id/estado` porque no están implementados.

**Evidencia.** `docs/openapi.yaml`, `docs/bitacora-m5.md`.

### 4.4 Workflow de CI en GitHub Actions

**Contexto.** El proyecto necesitaba ejecutar typecheck y tests en cada PR/push, con Node.js 20 y caché de npm.

**Qué hizo la IA.** Propuso el workflow, los pasos de checkout/setup-node, `npm ci`, `npm run typecheck` y `npm test`.

**Qué revisó el humano.** Agregó `permissions: contents: read`, corrigió los triggers para `main`/`master` y `push`/`pull_request`, y ajustó la caché a los tres `package-lock.json`. El retrabajo del 20% se concentró en permisos y triggers, no en la lógica de los pasos.

**Incidente real.** El PR #1 no ejecutó CI al principio porque tenía un conflicto en `README.md`; GitHub no corre workflows en PRs con conflictos. Se resolvió el conflicto y el pipeline empezó a ejecutarse. Esto no fue un error de la IA, sino una condición del repositorio que el equipo tuvo que diagnosticar.

**Resultado.** Corrida roja controlada y corrida verde documentadas; el pipeline detecta regresiones.

**Evidencia.** `.github/workflows/ci.yml`, `docs/bitacora-m5.md`, corridas `47462498208` y `47462604272`.

### 4.5 Detección y mitigación de BOLA / OWASP A01

**Contexto.** `POST /pedidos` confiaba en el `cooperativaId` del cuerpo. Un cliente podía crear un pedido a nombre de otra cooperativa.

**Qué hizo la IA.** Una vez planteada la auditoría, ayudó a recorrer el flujo, diseñar el middleware, comparar identidades y generar los tests de 401/403. También propuso el mensaje genérico de error.

**Qué revisó el humano.** El hallazgo inicial fue humano: la IA no detectó el control de acceso roto de forma autónoma. El equipo lo encontró al auditar OWASP A01 y luego usó la IA para acelerar el análisis y la corrección. El 75% de ahorro se refiere a esa fase de análisis/fix/tests, no a la detección autónoma. El retrabajo fue 0% porque el fix y los tests se aceptaron sin cambios de fondo.

**Resultado.** Middleware `x-cooperativa-id`, 401 sin identidad, 401 con identidad inválida, 403 al operar sobre otra cooperativa. Limitación documentada: en producción la identidad debe venir de JWT o sesión.

**Evidencia.** `api/src/seguridad.ts`, `api/src/pedidos/pedidos.routes.ts`, `api/src/pedidos/pedidos.test.ts`, commit `91742e4`, `docs/bitacora-m4.md`.

## 5. Impacto cualitativo

| Dimensión | Efecto observado | Evidencia |
|---|---|---|
| **Velocidad** | Menos tiempo en scaffolding, tests repetitivos, YAML y documentación | 5 tareas con ahorros estimados de 50% a 80% |
| **Calidad** | Más casos borde cubiertos y contratos más explícitos | 24 tests de API + 34 de web; OpenAPI con 400/401/403/404/409/500 |
| **Seguridad** | Mitigación de A01/BOLA y permisos mínimos en CI | `seguridad.ts`, tests 401/403, `contents: read` |
| **Mantenibilidad** | Separación de reglas, servicio, repositorio y transacción | `conTransaccion`, `pedidos.repositorio.ts`, `pedidos.reglas.ts` |
| **Consistencia documental** | Bitácoras, README, OpenAPI y cheatsheet con el mismo vocabulario | `docs/` y `README.md` |
| **Reproducibilidad** | Un comando local y un workflow en GitHub | `npm run check`, `.github/workflows/ci.yml` |

## 6. Límites del control humano

La IA fue útil, pero no autónoma. Estos son los puntos donde el criterio humano fue indispensable:

1. **Modelo de datos y alcance.** La regla de una cooperativa por pedido y el alcance sin pasarela de pago los decidió el equipo.
2. **Seguridad.** La IA puede reproducir el mismo sesgo del código que revisa. El caso BOLA se encontró con una auditoría humana de OWASP A01; además, la IA propuso en un momento confiar en el `cooperativaId` del cuerpo, lo que se rechazó.
3. **Revisión de tests.** Un test puede pasar y aun así validar el comportamiento equivocado. El equipo revisó códigos HTTP, mocks y límites de stock.
4. **Errores de tipado y APIs inventadas.** La IA puede imaginar imports, rutas o parámetros que no existen; `tsc`, los tests y la ejecución real los detectan.
5. **Documentación actualizada.** La IA no sabe qué se implementó realmente si no se le da el contexto; por eso las bitácoras distinguen `GET /productos` y `POST /pedidos` de los endpoints solo diseñados.
6. **Aceptación final.** El merge, la demo y la defensa son humanos. No hay auto-merge ni deploy automático.

## 7. Conclusión

El uso de IA tuvo un impacto **positivo en velocidad y calidad**, especialmente en tareas repetitivas y de documentación. Permitió llegar a una suite de 24 tests de API y 34 de web, un pipeline de CI funcional, una especificación OpenAPI y una mitigación de BOLA en menos tiempo del que habría requerido hacerlo todo desde cero.

El impacto no fue “la IA hizo el MVP”: fue **un multiplicador de borradores** que el equipo tuvo que dirigir, revisar y corregir. La calidad final depende de tres controles humanos: **tests que fallen cuando deben fallar**, **revisión de seguridad** y **aceptación del PR**. Sin esos controles, la velocidad de la IA puede aumentar también la velocidad de un error.

## 8. Próximas mediciones

Para la próxima iteración conviene instrumentar:

- tiempo real por tarea (inicio/fin) y tiempo de revisión;
- cantidad de comentarios de review y retrabajo en horas;
- defectos escapados a la demo o a producción;
- cobertura de líneas y de ramas;
- duración y tasa de éxito del CI;
- tiempo desde el PR hasta el merge.

Con esos datos, los porcentajes de esta matriz podrán reemplazarse por métricas verificables y compararse contra una línea base sin IA.
