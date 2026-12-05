# Cheatsheet · Feria Andina

> Una página para trabajar en el repo sin repetir errores. Comandos, prompts, reglas y checklist de entrega.

## 1. Prompts que funcionaron

| Objetivo | Prompt base | Por qué funcionó |
|---|---|---|
| Diseñar modelo/contrato | “Actuá como desarrollador backend de Feria Andina. Diseñá el modelo de datos de cooperativas, productos y pedidos. Indicá qué guarda cada entidad y cómo se relaciona. Entregá una tabla y un ejemplo con dos productos.” | Obliga a explicitar relaciones y reglas antes de escribir código |
| Implementar endpoint | “Implementá `POST /pedidos` con validación de cuerpo, control de stock, transacción y tests para 201/400/401/403/404/409/500. Usá solo dependencias y archivos existentes; si falta algo, decilo.” | Pide casos de error y evita imports inventados |
| Auditar seguridad | “Auditá `POST /pedidos` contra OWASP A01/BOLA. La identidad debe venir de `x-cooperativa-id`, no del cuerpo. Agregá 401/403 y tests que lo demuestren.” | Convierte una regla difusa en casos verificables |
| Refactorizar | “Extraé el SQL a un repositorio y centralizá `BEGIN/COMMIT/ROLLBACK` en `conTransaccion`. No cambies el comportamiento; mantené los tests verdes.” | Limita el alcance y protege la suite |
| Documentar API | “Generá OpenAPI 3.0.3 para `GET /productos` y `POST /pedidos`, con 400/401/403/404/409/500 y esquemas. Validá el YAML con `js-yaml`.” | Fuerza contrato completo y validación |
| Crear CI | “Creá un workflow para `pull_request` y `push` a `main`/`master`, Node 20, `npm ci`, `typecheck` y `test`, con `permissions: contents: read`.” | Incluye triggers y least privilege desde el inicio |
| Consolidar docs | “Resumí las decisiones en ADR: contexto, decisión, alternativas, consecuencias y evidencia. Distinguí aceptadas de descartadas y no inventes métricas.” | Evita documentación genérica o falsa |

**Regla de oro para prompts:** dar rol, objetivo, contexto, restricciones y formato; pedir que la IA declare lo que no sabe.

## 2. Comandos principales

| Necesidad | Comando |
|---|---|
| Instalar todo | `npm install` (el `postinstall` instala `api/` y `web/`) |
| Levantar API + web | `npm run dev:all` |
| Solo API | `npm run dev` o `npm --prefix api run start` |
| Solo web | `npm run dev:web` |
| Verificar tipos + tests | `npm run check` |
| Alias histórico | `npm run verify` |
| Tests por parte | `npm run test:api` / `npm run test:web` |
| Typecheck | `npm run typecheck` |
| Build de producción web | `npm --prefix web run build` |
| Auditar dependencias | `npm --prefix api audit --omit=dev` y `npm --prefix web audit --omit=dev` |
| Validar OpenAPI | `npx --yes js-yaml docs/openapi.yaml` |
| Ver contenedor | `docker ps --filter name=postgres-feria` |
| Iniciar PostgreSQL | `docker start postgres-feria` |
| Reset de esquema | `docker exec -i postgres-feria psql -U postgres -d feria_andina < schema.sql` |
| Reset de seed | `docker exec -i postgres-feria psql -U postgres -d feria_andina < seed.sql` |
| PowerShell (redirección) | `Get-Content schema.sql \| docker exec -i postgres-feria psql -U postgres -d feria_andina` |
| Probar catálogo | `curl.exe "http://localhost:3000/productos?cooperativaId=1"` |
| Crear pedido | `curl.exe -X POST http://localhost:3000/pedidos -H "Content-Type: application/json" -H "x-cooperativa-id: 1" -d '{"cooperativaId":1,"items":[{"productoId":1,"cantidad":2}]}'` |
| Estado del repo | `git status --short --branch` |
| Historial | `git log --oneline --decorate -n 10` |
| Publicar rama | `git push origin modulo5-ci` |

> En PowerShell, si `npm` falla por la política de scripts, usar `npm.cmd`.

## 3. Reglas clave de `AGENTS.md`

- TypeScript estricto: **no usar `any`**.
- Nombres de variables, funciones y componentes **en español**.
- Validar los parámetros en la ruta **antes** de llamar al servicio.
- **No confiar en el `cooperativaId` del cliente**: usar la cooperativa autenticada.
- SQL siempre con parámetros (`$1`, `$2`); **nunca** `${}` ni concatenación.
- Los errores 500 devuelven un mensaje genérico; el detalle va al log.
- Todo cambio va con tests, incluidos casos de error y límites.
- No agregar dependencias nuevas sin avisar al equipo.
- Commits con **Conventional Commits** (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`).
- No leer ni modificar archivos `.env`.
- No ajustar los tests para que pasen: si falla, se revisa el código.

## 4. Errores típicos de la IA y cómo prevenirlos

| Error | Cómo se detecta | Prevención |
|---|---|---|
| **Import inventado** o ruta que no existe | `tsc`, `vite build`, tests | Pedir “usá solo archivos/dependencias existentes”; revisar `package.json` y el árbol |
| **Query SQL sin parámetros** o placeholders desalineados | Code review, grep de `${`, tests | Usar `$1`, `$2`; revisar que la cantidad de valores coincida |
| **Confiar en el `cooperativaId` del cuerpo** | Auditoría A01/BOLA; test con otra cooperativa | Middleware `x-cooperativa-id`; comparar identidad; tests 401/403 |
| **Código HTTP equivocado** (401 vs 403, 400 vs 409) | Tests de contrato y OpenAPI | Tabla de errores explícita y tests por código |
| **Exponer el error crudo de PostgreSQL** | Revisión de respuestas 500 | Mensaje genérico + `console.error` |
| **Estado async en `useState`** en lugar de Redux | Revisión de `catalogoSlice`/tests | `extraReducers` para `pending`/`fulfilled`/`rejected` |
| **Ruta duplicada o mal montada** | `GET /` 404, `curl` a endpoints | Revisar `app.ts`; probar cada ruta con `curl` |
| **Documentación desactualizada** | README/OpenAPI no coinciden con el código | Actualizar docs en el mismo commit; validar YAML |
| **API 500 por base caída** | `/productos` responde 500 | Abrir Docker Desktop, `docker start postgres-feria`, revisar logs |
| **Node incompatible** | Vite/Vitest fallan al arrancar | `node -v`; Node >= 20.19 (ideal 22/24) |
| **Proxy de Vite faltante** | La web no llega a `/productos` | Revisar `web/vite.config.ts` y reiniciar Vite |
| **Comando `npm` bloqueado en PowerShell** | Error de `npm.ps1` | Usar `npm.cmd` |

## 5. Checklist antes de commitear

- [ ] `npm run check` en verde (API + web).
- [ ] `npm --prefix web run build` en verde si se tocó frontend.
- [ ] `git diff --check` sin errores de espacios.
- [ ] Ningún `.env`, secreto o `node_modules` staged.
- [ ] Tests nuevos para el cambio y para los casos de error.
- [ ] README/OpenAPI/bitácora actualizados si cambió el contrato.
- [ ] Commit con Conventional Commits y mensaje en español.
- [ ] `git push origin modulo5-ci` y CI en verde.

## 6. Enlaces rápidos

- Repo: <https://github.com/FacuHere/Feria_Andina_Demo>
- PR #1: <https://github.com/FacuHere/Feria_Andina_Demo/pull/1>
- Plan: [`docs/plan.md`](plan.md)
- Bitácora integrada: [`docs/bitacora.md`](bitacora.md)
- Impacto: [`docs/impacto.md`](impacto.md)
- OpenAPI: [`docs/openapi.yaml`](openapi.yaml)
- Reglas: [`AGENTS.md`](../AGENTS.md)
