# Feria Andina · API + Web

API REST y frontend del proyecto **Feria Andina**, desarrollado para el curso **AI Developer Accelerator & Professional Skills** (Alkemy + Provincia de Jujuy).

El repositorio reúne el catálogo de productos de cooperativas, la creación transaccional de pedidos, el control de acceso por cooperativa y la automatización de calidad con GitHub Actions.

## Stack

- **Backend:** Node.js + Express 4 + PostgreSQL (`pg`) + TypeScript.
- **Frontend:** React 18 + Redux Toolkit + TypeScript + CSS Modules.
- **Tests:** Vitest, Supertest y Testing Library.
- **CI:** GitHub Actions (Node.js 20).

## Documentación de entrega

| Documento | Contenido |
|---|---|
| [`docs/plan.md`](docs/plan.md) | Hoja de ruta M3–M5, distribución del equipo, arquitectura y brechas |
| [`docs/bitacora.md`](docs/bitacora.md) | Bitácora integrada de decisiones aceptadas y descartadas |
| [`docs/impacto.md`](docs/impacto.md) | Matriz de impacto del uso de IA en cinco tareas reales |
| [`docs/cheatsheet.md`](docs/cheatsheet.md) | Prompts, comandos, reglas y errores típicos |

## Requisitos previos

- **Node.js >= 20.19** y npm >= 10.
- **PostgreSQL 14+** con una base de datos para el proyecto y las tablas `cooperativas`, `productos`, `pedidos` e `items_pedido`.

> La consigna del Módulo 5 menciona Node.js >= 18, pero Vite 8 exige Node.js >= 20.19 y Vitest 4 no es compatible con Node 18. El `package.json` declara `engines.node >= 20.19` y el pipeline fija Node.js 20.

## Puesta en marcha

1. Clonar el repositorio e ingresar al directorio:

   ```bash
   git clone https://github.com/FacuHere/Feria_Andina_Demo.git
   cd Feria_Andina_Demo
   ```

2. Copiar las variables de entorno de ejemplo al directorio de la API:

   ```bash
   cp .env.example api/.env
   ```

   En Windows (PowerShell o CMD):

   ```powershell
   Copy-Item .env.example api/.env
   ```

3. Instalar las dependencias de la raíz, la API y la web:

   ```bash
   npm install
   ```

   El script `postinstall` ejecuta la instalación de `api/` y `web/`.

4. Iniciar la API en modo desarrollo:

   ```bash
   npm run dev
   ```

   La API queda escuchando en `http://localhost:3000` (o en el puerto definido en `PORT`).

5. Iniciar la web con Vite (en otra terminal):

   ```bash
   npm run dev:web
   ```

   La web queda en `http://localhost:5173` y redirige `/productos` y `/pedidos` a la API.

   Para levantar ambos servidores con un solo comando:

   ```bash
   npm run dev:all
   ```

6. Ejecutar los tests:

   ```bash
   npm test          # tests de API y web
   npm run check     # typecheck + tests
   npm run verify    # alias histórico de typecheck + tests
   ```

## Base de datos local

Con PostgreSQL corriendo en Docker:

```bash
docker run -d --name postgres-feria \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=feria_andina \
  -p 5432:5432 \
  -v feria_andina_pgdata:/var/lib/postgresql \
  postgres

docker exec -i postgres-feria psql -U postgres -d feria_andina < schema.sql
docker exec -i postgres-feria psql -U postgres -d feria_andina < seed.sql
```

`schema.sql` crea las tablas y `seed.sql` carga 1 cooperativa y 6 productos de demostración. Ambos scripts reinician los datos.

> En PowerShell, la redirección `< archivo.sql` no funciona. Usar:
>
> ```powershell
> Get-Content schema.sql | docker exec -i postgres-feria psql -U postgres -d feria_andina
> Get-Content seed.sql | docker exec -i postgres-feria psql -U postgres -d feria_andina
> ```

## Variables de entorno

| Variable | Obligatoria | Valor por defecto | Descripción |
|---|---|---|---|
| `PORT` | No | `3000` | Puerto HTTP de la API. |
| `DB_HOST` | No | `localhost` | Host de PostgreSQL. |
| `DB_PORT` | No | `5432` | Puerto de PostgreSQL. |
| `DB_USER` | No | `postgres` | Usuario de PostgreSQL. |
| `DB_PASSWORD` | No | `postgres` | Contraseña de PostgreSQL. |
| `DB_NAME` | No | `feria_andina` | Nombre de la base de datos. |
| `DATABASE_URL` | No | — | Alternativa a las variables `DB_*`: cadena completa de conexión. |

El archivo `api/.env` está ignorado por Git. Nunca se deben commitear credenciales reales.

## Endpoints

| Método | Ruta | Descripción | Autenticación |
|---|---|---|---|
| `GET` | `/productos?cooperativaId=1&pagina=1` | Lista los productos de una cooperativa con paginación fija de 20. | Pública |
| `POST` | `/pedidos` | Crea un pedido y descuenta stock de forma transaccional. | Cabecera `x-cooperativa-id` obligatoria |

La especificación completa está en [`docs/openapi.yaml`](docs/openapi.yaml) y el diseño funcional en [`docs/api-pedidos.md`](docs/api-pedidos.md).

### Ejemplo de pedido

```bash
curl -X POST http://localhost:3000/pedidos \
  -H "Content-Type: application/json" \
  -H "x-cooperativa-id: 1" \
  -d '{"cooperativaId":1,"items":[{"productoId":1,"cantidad":2}]}'
```

> `x-cooperativa-id` simula la identidad autenticada en este ejercicio. En producción debe provenir de un JWT o de una sesión validada, nunca de una cabecera elegida por el cliente.

## Scripts disponibles

| Comando | Qué hace |
|---|---|
| `npm run setup` | Instala las dependencias de `api/` y `web/`. |
| `npm run dev` | Inicia la API con recarga automática (`tsx watch`). |
| `npm run dev:web` | Inicia la web con Vite en `http://localhost:5173`. |
| `npm run dev:all` | Levanta la API y la web en simultáneo (la API sin recarga automática). |
| `npm test` | Ejecuta los tests de API y web. |
| `npm run test:api` | Ejecuta solo los tests de la API. |
| `npm run test:web` | Ejecuta solo los tests de la web. |
| `npm run typecheck` | Verifica los tipos de API y web. |
| `npm run check` | Ejecuta `typecheck` y `test`. Es el comando que usa el CI. |
| `npm run verify` | Alias histórico de `typecheck` + `test`. |

## Estructura del proyecto

```text
.
├── .github/workflows/ci.yml      # Pipeline de GitHub Actions
├── .agents/skills/               # Skills de IA del equipo
├── api/
│   ├── src/
│   │   ├── pedidos/              # Reglas, servicio, repositorio, rutas y tests
│   │   ├── productos/            # Catálogo: rutas, servicio y tests
│   │   ├── app.ts                # Aplicación Express
│   │   ├── db.ts                 # Pool y helper de transacciones
│   │   ├── index.ts              # Arranque del servidor
│   │   └── seguridad.ts          # Middleware de autorización por cooperativa
│   ├── package.json
│   └── vitest.config.ts
├── docs/
│   ├── plan.md                   # Plan del MVP y arquitectura
│   ├── bitacora.md               # Bitácora integrada de decisiones
│   ├── impacto.md                # Matriz de impacto del uso de IA
│   ├── cheatsheet.md             # Comandos, prompts y reglas
│   ├── api-pedidos.md            # Contrato funcional de pedidos
│   ├── openapi.yaml              # Especificación OpenAPI 3
│   └── bitacora-m*.md            # Bitácoras de los módulos
├── web/
│   └── src/
│       ├── carrito/              # Cálculo de totales
│       └── catalogo/             # Componentes y slice de Redux
├── AGENTS.md                     # Reglas y comandos de IA
├── CHANGELOG.md                  # Historial de versiones (Keep a Changelog)
├── package.json
└── README.md
```

## Calidad y CI

El workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) se ejecuta en cada `pull_request` y `push` hacia `main` o `master`, con permisos de solo lectura (`contents: read`). Usa Node.js 20 con caché de npm y ejecuta:

```text
npm ci
npm run typecheck
npm test
```

Para reproducir la verificación localmente:

```bash
npm run check
```

## Versionado

La versión vigente es **v1.1.0** (SemVer MINOR). El detalle de los cambios está en [`CHANGELOG.md`](CHANGELOG.md).

## Integrantes

- [csongedyanto](https://github.com/csongedyanto)
- [FacuHere](https://github.com/FacuHere)
- [axel4679](https://github.com/axel4679)
- [KROMA-networking](https://github.com/KROMA-networking)
