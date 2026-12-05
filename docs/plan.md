# Plan del MVP · Feria Andina

> Documento de planificación para la entrega final del MVP.
> Versión del proyecto: **1.1.0** · Rama de entrega: `modulo5-ci` · Fecha: 2026-12-04.

## 1. Objetivo

Ordenar el desarrollo del MVP de Feria Andina desde el catálogo (Módulo 3) hasta la automatización y la documentación de cierre (Módulo 5), dejando explícitos:

- qué se construyó y con qué evidencia;
- cómo se distribuyó el trabajo en el equipo;
- la arquitectura técnica de la solución;
- qué queda pendiente y cómo se mitiga antes de la demo.

El alcance funcional es un catálogo público de productos por cooperativa y el alta transaccional de pedidos con control de stock y de acceso por cooperativa. La web permite armar un carrito y confirmar el pedido contra la API.

## 2. Estado real del MVP

| Capacidad | Estado | Evidencia |
|---|---|---|
| Catálogo `GET /productos` con paginación fija de 20 | ✅ Implementado | `api/src/productos/productos.routes.ts`, `productos.servicio.ts` |
| Alta de pedidos `POST /pedidos` | ✅ Implementado | `api/src/pedidos/pedidos.routes.ts` |
| Descuento de stock transaccional | ✅ Implementado | `api/src/pedidos/pedidos.servicio.ts`, `pedidos.repositorio.ts` |
| Control de acceso BOLA/IDOR con `x-cooperativa-id` | ✅ Implementado como stub | `api/src/seguridad.ts`; respuestas `401`/`403` |
| Catálogo web con React + Redux Toolkit | ✅ Implementado | `web/src/catalogo/`, `web/src/store.ts` |
| Carrito y confirmación de pedido | ✅ Implementado | `web/src/carrito/`, `POST /pedidos` |
| Especificación OpenAPI 3.0.3 | ✅ Implementada para 2 endpoints | `docs/openapi.yaml` |
| Pipeline de GitHub Actions | ✅ Implementado y verificado | `.github/workflows/ci.yml`; corridas roja y verde del PR #1 |
| Documentación por módulo (M2–M5) | ✅ Disponible | `docs/bitacora-m2.md` a `docs/bitacora-m5.md` |
| Documentación integradora final | ✅ Este entregable | `docs/plan.md`, `docs/bitacora.md`, `docs/impacto.md`, `docs/cheatsheet.md` |
| `GET /pedidos/:id` | ❌ No implementado | Diseñado en `docs/api-pedidos.md` |
| `PATCH /pedidos/:id/estado` | ❌ No implementado | Diseñado en `docs/api-pedidos.md` |
| Autenticación real (JWT/sesión) | ❌ Fuera del MVP actual | La cabecera `x-cooperativa-id` simula identidad |
| Ruta raíz o de salud (`GET /`, `/health`) | ❌ No implementada | `GET /` devuelve 404 de Express |
| Imágenes de producto en API/web | ⚠️ Parcial | `imagen_url` existe en la base y el seed, pero la API no la devuelve ni la UI la muestra |
| pgAdmin reproducible con Docker Compose | ❌ No implementado | Hoy se configura manualmente; no hay `docker-compose.yml` |
| Base limpia para la demo | ⚠️ Requiere reset | Ejecutar `schema.sql` y `seed.sql` antes de presentar |

> Importante: este plan no afirma que los endpoints de consulta y cambio de estado estén terminados. Están diseñados en `docs/api-pedidos.md`, pero el código actual solo expone `GET /productos` y `POST /pedidos`.

## 3. Hoja de ruta M3 → M5

| Etapa | Objetivo | Entregables principales | Criterio de salida |
|---|---|---|---|
| **M3 · Catálogo** | Construir la primera vertical del producto | Esquema de base, `GET /productos`, catálogo React + Redux, tests de API/web, bitácora M3 | La API devuelve productos por cooperativa y la web los renderiza con estados de carga, éxito y error |
| **M4 · Calidad y seguridad** | Incorporar pedidos, transacciones y control de acceso | `POST /pedidos`, reglas de stock, `conTransaccion`, repositorio, middleware BOLA, tests de casos borde, refactors, bitácora M4 | Un pedido descuenta stock de forma atómica; sin identidad devuelve 401; otra cooperativa devuelve 403; tests en verde |
| **M5 · Automatización y cierre** | Demostrar que el proyecto se verifica y se documenta solo | OpenAPI, README verificado, `npm run check`, workflow de CI, carrito, PR #1, corridas roja/verde, bitácora M5 | CI ejecuta typecheck y tests en cada PR/push; el PR queda en verde; la demo se puede reproducir desde el README |
| **Cierre · Entrega final** | Consolidar la evidencia para la rúbrica integradora | `plan.md`, `bitacora.md`, `impacto.md`, `cheatsheet.md`, checklist de demo | Un evaluador puede entender qué se hizo, cómo se probó y qué falta sin leer todo el código |

### Secuencia y dependencias

1. **M3** define el esquema y el contrato del catálogo.
2. **M4** reutiliza el esquema, agrega pedidos y seguridad; depende de que el catálogo y la base estén estables.
3. **M5** automatiza la verificación sobre lo anterior; no agrega funcionalidad de negocio crítica, salvo el carrito y la documentación.
4. **Cierre** depende de que M3–M5 estén integrados en la rama y el PR esté revisado.

## 4. Distribución de tareas en el equipo

El historial de este repositorio está concentrado en **FacuHere** (la gran mayoría de los commits), con una contribución registrada a nombre de **Luis Facundo Heredia** (mismo correo de contacto). No hay evidencia suficiente en Git para atribuir archivos individuales a los otros integrantes. Por eso, la siguiente tabla es una **propuesta de responsabilidades para el cierre**, no una atribución histórica:

| Frente | Responsable propuesto | Apoyo | Entregables |
|---|---|---|---|
| Backend, base de datos e integración | FacuHere | csongedyanto | `GET /productos`, `POST /pedidos`, transacciones, seguridad, migraciones/seed |
| Frontend y experiencia de usuario | csongedyanto | FacuHere | Catálogo, tarjetas, carrito, estilos, estados de carga y error |
| QA, tests y casos borde | axel4679 | FacuHere | Matriz de pruebas, tests de API/web, verificación de stock y concurrencia |
| Seguridad y revisión técnica | KROMA-networking | FacuHere | Auditoría OWASP A01/BOLA, revisión de PR, validación de respuestas 401/403 |
| DevOps, CI y documentación | FacuHere | Equipo completo | Workflow, README, OpenAPI, bitácoras, documentos finales y demo |

**Regla de trabajo:** cada cambio debe incluir código, tests y documentación; el merge y la aceptación final son humanos. Si el equipo acuerda otra distribución, esta tabla debe actualizarse antes de la presentación.

## 5. Arquitectura técnica

### 5.1 Vista general

```mermaid
flowchart LR
  U[Usuario] --> W[React 18 + Redux Toolkit]
  W -->|fetch /productos y /pedidos| V[Vite dev server :5173]
  V -->|proxy| A[Express API :3000]
  A --> S[Middleware de seguridad]
  S --> R[Reglas de negocio puras]
  R --> SV[Servicio + conTransaccion]
  SV --> REP[Repositorio SQL]
  REP --> DB[(PostgreSQL :5432)]
  CI[GitHub Actions] -->|npm ci + typecheck + test| W
  CI --> A
```

### 5.2 Frontend

- **Stack:** React 18, TypeScript estricto, Redux Toolkit, React Redux, Vite 8 y CSS Modules.
- **Store:** `web/src/store.ts` combina los slices `catalogo` y `carrito`.
- **Catálogo:** `web/src/catalogo/Catalogo.tsx` dispara la carga y `TarjetaProducto.tsx` muestra precio en ARS, stock y acción de agregar.
- **Carrito:** `web/src/carrito/carritoSlice.ts` maneja ítems, cantidades, total y el thunk `confirmarPedido`, que envía `POST /pedidos` con `x-cooperativa-id` y el cuerpo `{ cooperativaId, items }`.
- **Proxy:** `web/vite.config.ts` redirige `/productos` y `/pedidos` a `http://localhost:3000`, evitando CORS en desarrollo.

### 5.3 Backend

| Capa | Archivo(s) | Responsabilidad |
|---|---|---|
| Entrada HTTP | `api/src/app.ts`, `api/src/index.ts` | Crear Express, montar routers y escuchar el puerto |
| Rutas | `api/src/productos/productos.routes.ts`, `api/src/pedidos/pedidos.routes.ts` | Validar parámetros, aplicar middleware y traducir errores a HTTP |
| Seguridad | `api/src/seguridad.ts` | Parsear `x-cooperativa-id`, exigir identidad y comparar cooperativa |
| Reglas puras | `api/src/pedidos/pedidos.reglas.ts` | Validar cuerpo/ítems, agrupar cantidades y calcular stock |
| Servicio | `api/src/pedidos/pedidos.servicio.ts` | Orquestar la transacción y las reglas |
| Repositorio | `api/src/pedidos/pedidos.repositorio.ts` | SQL, bloqueo `FOR UPDATE`, inserción y descuento en lote |
| Infraestructura | `api/src/db.ts`, `api/src/env.ts` | Pool, `conTransaccion`, carga de `.env` |
| Catálogo | `api/src/productos/productos.servicio.ts` | Consulta paginada con SQL parametrizado |

### 5.4 Flujo de `POST /pedidos`

1. El cliente envía `x-cooperativa-id` y el cuerpo `{ cooperativaId, items }`.
2. `requerirCooperativaAutenticada` valida la cabecera: si falta o es inválida, responde **401**.
3. `validarCuerpoPedido` valida IDs, cantidades y lista no vacía: si falla, responde **400**.
4. `autorizarCooperativa` compara la identidad con el `cooperativaId` del cuerpo: si no coincide, responde **403**.
5. `crearPedido` abre una transacción con `conTransaccion`.
6. Verifica que la cooperativa exista (**404** si no).
7. Agrupa cantidades por producto y bloquea las filas con `ORDER BY id ... FOR UPDATE`.
8. Valida pertenencia y stock total; un producto de otra cooperativa es **400** y el stock insuficiente es **409**.
9. Inserta el pedido y los ítems, descuenta stock y hace `COMMIT`.
10. Responde **201** con `{ id }`; ante cualquier error hace `ROLLBACK` y responde el código correspondiente o un **500** genérico.

### 5.5 Modelo de datos

| Tabla | Campos principales | Relaciones |
|---|---|---|
| `cooperativas` | `id`, `nombre` | 1:N con `productos` y `pedidos` |
| `productos` | `id`, `cooperativa_id`, `nombre`, `precio`, `stock`, `categoria`, `imagen_url` | N:1 con `cooperativas`; 1:N con `items_pedido` |
| `pedidos` | `id`, `cooperativa_id`, `estado`, `creado_en` | N:1 con `cooperativas`; 1:N con `items_pedido` |
| `items_pedido` | `id`, `pedido_id`, `producto_id`, `cantidad` | N:1 con `pedidos` y `productos` |

Restricciones relevantes: `stock >= 0`, `cantidad > 0`, `estado IN ('pendiente', 'preparado')`, claves foráneas e índices por cooperativa y por pedido.

El seed de demostración carga 1 cooperativa (`Cooperativa Textil Andina`) y 6 productos, con stock inicial 12, 8, 15, 20, 3 y 25. Cualquier pedido de prueba modifica esos valores; por eso la demo se reinicia con `schema.sql` + `seed.sql`.

### 5.6 Verificación y CI

- `npm run check` = `typecheck` + tests de API y web.
- `npm run verify` = alias histórico del mismo flujo.
- GitHub Actions usa Node.js 20, `npm ci`, `npm run typecheck` y `npm test`, con `permissions: contents: read`.
- El PR #1 tiene una corrida roja controlada y una corrida verde; los enlaces están en `docs/bitacora-m5.md`.

## 6. Riesgos, brechas y mitigaciones

| Riesgo / brecha | Impacto | Mitigación | ¿Bloquea la demo? |
|---|---|---|---|
| Docker Desktop o `postgres-feria` detenidos | La API arranca, pero `/productos` responde 500 | Abrir Docker Desktop, `docker start postgres-feria` y verificar el puerto 5432 | Sí, para datos reales |
| Base con pedidos de prueba | El stock mostrado no es el del seed | Ejecutar `schema.sql` y `seed.sql` antes de presentar | Sí |
| `x-cooperativa-id` es un stub | No hay autenticación real | Documentar la limitación; en producción usar JWT/sesión | No para la demo, sí para seguridad real |
| `GET /pedidos/:id` y `PATCH /pedidos/:id/estado` no implementados | No se puede consultar un pedido ni cambiar su estado desde la API | Implementarlos si la rúbrica los exige; el contrato ya está en `docs/api-pedidos.md` | Depende de la consigna |
| `GET /` devuelve 404 | Parece que la API no tiene rutas | Agregar `GET /` o `/health` con un índice de endpoints | No, pero mejora la demo |
| `imagen_url` no se expone | La web no muestra imágenes del seed | Agregar el campo a la consulta, al tipo y a la tarjeta; tests | No |
| pgAdmin sin `docker-compose.yml` | La configuración no es reproducible | Documentar el comando manual o agregar Compose con red propia | No |
| PR #1 sin mergear | `main` no tiene la última versión | Revisar y mergear el PR cuando la verificación esté aprobada | Sí, para entregar en `main` |
| Historial concentrado en un autor | No se puede atribuir el trabajo por integrante | Usar esta planificación como propuesta y aclararlo en la defensa | No |

## 7. Checklist de cierre

- [x] API de catálogo y pedidos implementada.
- [x] Transacciones y bloqueo de stock.
- [x] Control de acceso BOLA con 401/403.
- [x] Tests de API y web en verde.
- [x] Typecheck en verde.
- [x] OpenAPI 3.0.3 para los endpoints implementados.
- [x] Workflow de CI con permisos mínimos.
- [x] Corrida roja y verde documentadas.
- [x] Bitácoras M2–M5.
- [x] Documentos finales `plan.md`, `bitacora.md`, `impacto.md`, `cheatsheet.md`.
- [ ] Mergear el PR #1 a `main`.
- [ ] Resetear la base con `schema.sql` + `seed.sql`.
- [ ] Verificar la demo completa con Docker Desktop encendido.
- [ ] Implementar `GET /pedidos/:id` y `PATCH /pedidos/:id/estado` si la rúbrica lo exige.
- [ ] Agregar `GET /` o `/health` para la presentación.

## 8. Trazabilidad para la evaluación integradora

| Bloque de evaluación | Dónde está la evidencia |
|---|---|
| Planificación y arquitectura | Este `docs/plan.md`; `README.md` |
| Decisiones y uso de IA | `docs/bitacora.md` + bitácoras M2–M5 |
| Impacto del uso de IA | `docs/impacto.md` |
| Operación y reproducibilidad | `docs/cheatsheet.md`; `README.md`; `package.json` |
| Calidad y automatización | Tests de API/web; `.github/workflows/ci.yml`; `docs/bitacora-m5.md` |
| Seguridad | `api/src/seguridad.ts`; tests de 401/403; `docs/bitacora-m4.md` |
| Contrato de API | `docs/openapi.yaml`; `docs/api-pedidos.md` |
| Demo | `schema.sql`; `seed.sql`; comandos del README |

## 9. Enlaces de referencia

- Repositorio: <https://github.com/FacuHere/Feria_Andina_Demo>
- Pull Request #1: <https://github.com/FacuHere/Feria_Andina_Demo/pull/1>
- Bitácora M5 y corridas: [`docs/bitacora-m5.md`](bitacora-m5.md)
- Contrato funcional de pedidos: [`docs/api-pedidos.md`](api-pedidos.md)
- Especificación OpenAPI: [`docs/openapi.yaml`](openapi.yaml)
- Reglas para agentes: [`AGENTS.md`](../AGENTS.md)
