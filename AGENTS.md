# AGENTS.md · Feria Andina (equipo)

## Stack
- Frontend: React 18 + TypeScript (modo estricto) + Redux Toolkit. Estilos con CSS Modules.
- Backend: Node + Express + PostgreSQL (librería `pg`).
- Tests: Vitest.

## Reglas
- TypeScript estricto: no usar `any`.
- Nombres de variables, funciones y componentes en español (`producto`, `pedido`, `cooperativa`).
- Validar los parámetros en la ruta antes de llamar al servicio.
- No confiar en el `cooperativaId` que envía el cliente para autorizar: usar la cooperativa autenticada.
- SQL siempre con parámetros (`$1`, `$2`); nunca `${}` ni concatenación.
- Los errores 500 devuelven un mensaje genérico; el detalle va al log, nunca al cliente.
- Todo cambio va con sus tests, incluidos los casos de error y los límites.
- No agregar dependencias nuevas sin avisar al equipo.
- Commits con Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`).

## Estructura de la API
Definida en `docs/api-pedidos.md`: rutas, validaciones, controladores y servicios en `api/src/`.

## Skills disponibles
Están en `.agents/skills/`: `nuevo-endpoint`, `debug-error` y `refactor-seguro`.

## Comando `/describir-pr`

Cuando se invoque `/describir-pr`, analizá los cambios de la rama actual contra `main` y generá una descripción de PR en Markdown con esta estructura:

1. **Qué cambia**: resumen de archivos, endpoints, componentes y scripts modificados. Basarse en `git diff --stat main...HEAD` y `git log --oneline main..HEAD`.
2. **Por qué**: problema o necesidad que resuelve cada cambio, vinculado al módulo o issue correspondiente.
3. **Cómo probarlo**: pasos reproducibles, comandos ejecutados (`npm run check`, `npm run verify`) y resultados reales de los tests.
4. **Riesgos**: migraciones, variables de entorno nuevas, cambios de contrato, impacto en seguridad y rollback.

Reglas:

- No inventar archivos, endpoints, hashes ni resultados de tests.
- Mencionar explícitamente si hay breaking changes o cambios de configuración.
- Incluir una lista de verificación con typecheck, tests de API y tests de web.
- No abrir el PR, no hacer merge y no modificar el repositorio: solo generar el texto para revisión humana.

## No hacer
- No leer ni modificar archivos `.env`.
- No cambiar la estructura de carpetas sin acordarlo.
- No ajustar los tests para que pasen: si un test falla, se revisa el código.
