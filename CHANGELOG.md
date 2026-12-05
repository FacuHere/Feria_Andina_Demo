# Changelog

Todos los cambios notables de este proyecto se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el versionado adopta [SemVer](https://semver.org/lang/es/).

## [Unreleased]

### Added

- Documentación final del MVP: plan de desarrollo, bitácora integrada de decisiones, matriz de impacto del uso de IA y cheatsheet operativa.

### Changed

- Se actualizaron los enlaces del README, el CHANGELOG y OpenAPI al repositorio `FacuHere/Feria_Andina_Demo`.

## [1.1.0] - 2026-12-04

### Added

- Endpoint `GET /productos` con paginación fija de 20, validación de `cooperativaId` y `pagina`, y consultas SQL parametrizadas.
- Endpoint `POST /pedidos` con validación del cuerpo, control de stock total, transacción y descuento de stock.
- Middleware de autorización por cooperativa (`x-cooperativa-id`) con respuestas `401` y `403`.
- Catálogo web con React, Redux Toolkit, tarjetas de producto y formato de precios en ARS.
- Especificación OpenAPI 3 en `docs/openapi.yaml`.
- Pipeline de GitHub Actions para `pull_request` hacia `main`, con Node.js 20 y caché de npm.
- Script `npm run check` para ejecutar typecheck y tests en un solo comando.
- Comando de IA `/describir-pr` en `AGENTS.md` para generar descripciones estructuradas de PR.
- Archivo `.env.example` con las variables `PORT` y `DATABASE_URL`.

### Changed

- El servicio de pedidos se dividió en reglas puras, servicio orquestador y repositorio de acceso a datos.
- El manejo de transacciones se centralizó en el helper `conTransaccion` de `api/src/db.ts`.
- Las escrituras de ítems y stock pasaron de dos consultas por producto a dos consultas en lote con `unnest`.
- `leerEnteroPositivo` se centralizó en `api/src/seguridad.ts` y se reutiliza en productos y pedidos.

### Fixed

- Se corrigió el control de acceso BOLA/IDOR en `POST /pedidos`: la cooperativa se toma de la identidad autenticada y no del cuerpo.
- Se validan las cantidades totales cuando un producto aparece repetido en varios ítems.
- Los errores `500` devuelven un mensaje genérico y no exponen detalles internos de PostgreSQL.

### Security

- Mitigación de OWASP A01:2025 (Broken Access Control) con verificación de propiedad por cooperativa.
- Todas las consultas SQL usan parámetros (`$1`, `$2`, `$3`) o `unnest` con arreglos tipados; no hay interpolación de valores.
- El workflow de CI usa permisos mínimos (`contents: read`).

[Unreleased]: https://github.com/FacuHere/Feria_Andina_Demo/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/FacuHere/Feria_Andina_Demo/releases/tag/v1.1.0
