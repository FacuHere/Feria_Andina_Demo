# Feria Andina · API + Web

API REST y frontend del proyecto **Feria Andina**, desarrollado para el curso **AI Developer Accelerator & Professional Skills** (Alkemy + Provincia de Jujuy).

El repositorio reúne el catálogo de productos de cooperativas, la creación transaccional de pedidos, el control de acceso por cooperativa y la automatización de calidad con GitHub Actions.

## Stack

- **Backend:** Node.js + Express 4 + PostgreSQL (`pg`) + TypeScript.
- **Frontend:** React 18 + Redux Toolkit + TypeScript + CSS Modules.
- **Tests:** Vitest, Supertest y Testing Library.
- **CI:** GitHub Actions (Node.js 20).

## Requisitos previos

- **Node.js >= 20** y npm >= 10.
- **PostgreSQL 14+** con una base de datos para el proyecto y las tablas `cooperativas`, `productos`, `pedidos` e `items_pedido`.

> La consigna del Módulo 5 menciona Node.js >= 18, pero el `package.json` de este repositorio declara `engines.node >= 20` y Vitest 4 no es compatible con Node 18. El pipeline fija Node.js 20.

## Puesta en marcha

1. Clonar el repositorio e ingresar al directorio:

   ```bash
   git clone https://github.com/FacuHere/Feria_Andina_Modulo_4.git
   cd Feria_Andina_Modulo_4
   ```

2. Copiar las variables de entorno de ejemplo:

   ```bash
   cp .env.example .env
   ```

   En Windows (PowerShell o CMD):

   ```powershell
   Copy-Item .env.example .env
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

5. Ejecutar los tests:

   ```bash
   npm test          # tests de API y web
   npm run check     # typecheck + tests
   npm run verify    # alias histórico de typecheck + tests
   ```

## Variables de entorno

| Variable | Obligatoria | Valor por defecto | Descripción |
|---|---|---|---|
| `PORT` | No | `3000` | Puerto HTTP de la API. |
| `DATABASE_URL` | Sí | — | Cadena de conexión de PostgreSQL, por ejemplo `postgresql://usuario:clave@localhost:5432/feria_andina`. |

El archivo `.env` está ignorado por Git. Nunca se deben commitear credenciales reales.

## Endpoints

| Método | Ruta | Descripción | Autenticación |
|---|---|---|---|
| `GET` | `/productos?cooperativaId=3&pagina=1` | Lista los productos de una cooperativa con paginación fija de 20. | Pública |
| `POST` | `/pedidos` | Crea un pedido y descuenta stock de forma transaccional. | Cabecera `x-cooperativa-id` obligatoria |

La especificación completa está en [`docs/openapi.yaml`](docs/openapi.yaml) y el diseño funcional en [`docs/api-pedidos.md`](docs/api-pedidos.md).

### Ejemplo de pedido

```bash
curl -X POST http://localhost:3000/pedidos \
  -H "Content-Type: application/json" \
  -H "x-cooperativa-id: 3" \
  -d '{"cooperativaId":3,"items":[{"productoId":1,"cantidad":2}]}'
```

> `x-cooperativa-id` simula la identidad autenticada en este ejercicio. En producción debe provenir de un JWT o de una sesión validada, nunca de una cabecera elegida por el cliente.

## Scripts disponibles

| Comando | Qué hace |
|---|---|
| `npm run setup` | Instala las dependencias de `api/` y `web/`. |
| `npm run dev` | Inicia la API con recarga automática (`tsx watch`). |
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

El workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) se ejecuta en cada `pull_request` hacia `main` con permisos de solo lectura (`contents: read`). Usa Node.js 20 con caché de npm y ejecuta:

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
