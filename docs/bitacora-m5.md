# Bitácora M5 · Feria Andina se verifica sola

## 1. README

### Errores encontrados antes de la prueba en limpio

El README original no se podía seguir al pie de la letra. Al auditarlo contra los archivos reales detectamos:

1. **No existía `.env.example`**, por lo que el comando `cp .env.example .env` fallaba.
2. **No existía `npm run dev`** en la raíz ni en `api/`, aunque el README debía documentar la ejecución en desarrollo.
3. **No existía `npm run check`**; solo estaba `npm run verify`.
4. **La versión de Node no coincidía**: la consigna menciona Node.js >= 18, pero `package.json` declara `engines.node >= 20` y Vitest 4 no es compatible con Node 18.
5. **Faltaba documentar** la estructura del proyecto, las variables de entorno, los endpoints, OpenAPI y el workflow de CI.

### Soluciones aplicadas

- Se creó `.env.example` con `PORT` y `DATABASE_URL`.
- Se agregó `dev` en la raíz (`npm --prefix api run dev`) y en `api/` (`tsx watch src/index.ts`), con `tsx` como dependencia de desarrollo.
- Se agregó `check` como alias de `typecheck` + `test`.
- Se documentó **Node.js >= 20** como requisito real y se aclaró la diferencia con la consigna.
- Se completaron la puesta en marcha, los scripts, la estructura, los endpoints, OpenAPI, CI y versionado.

### Prueba en un clon limpio

Se clonó la rama `modulo5-ci` en un directorio temporal sin `node_modules` y se ejecutó la secuencia del README:

```text
git clone --branch modulo5-ci --single-branch <repo> m5-limpio
cp .env.example .env
npm install
npm run dev
npm run check
npm run verify
npm ci
npm run typecheck
npm test
```

Resultados reales:

- `npm install`: dependencias de API y web instaladas, **0 vulnerabilities**.
- `npm run dev`: `API de Feria Andina escuchando en http://localhost:3101`.
- `npm run check`: **API 24/24**, **Web 21/21**.
- `npm run verify`: **API 24/24**, **Web 21/21**.
- `npm ci` + `npm run typecheck` + `npm test`: **verde**, igual que el pipeline.

> Las cifras de web (21/21) corresponden al estado previo al carrito. Con el carrito, la suite actual tiene **34 tests de web**.

> Única advertencia no bloqueante: `npm` reportó la deprecación transitiva de `whatwg-encoding@3.1.1`. No afecta la instalación ni los tests.

---

## 2. OpenAPI

Se creó `docs/openapi.yaml` con OpenAPI 3.0.3 para:

- `GET /productos`: parámetros `cooperativaId` (obligatorio) y `pagina` (opcional, default 1); respuestas `200`, `400` y `500`.
- `POST /pedidos`: cabecera obligatoria `x-cooperativa-id`; body `NuevoPedido`; respuestas `201`, `400`, `401`, `403`, `404`, `409` y `500`.

### Diferencias detectadas al comparar la especificación con las rutas

1. La primera versión del YAML **no marcaba `x-cooperativa-id` como `required`** ni documentaba `401`/`403`. Se corrigió contra `api/src/pedidos/pedidos.routes.ts`.
2. `GET /productos` devuelve **un arreglo plano**, no un objeto con `items` y `total`. El esquema se ajustó a `type: array`.
3. `POST /pedidos` acepta el mismo `productoId` repetido en varios ítems y **suma las cantidades** para validar el stock total. Se documentó en la descripción de la operación.
4. La ruta valida primero el cuerpo (`400`) y después la identidad (`401`/`403`); la especificación lista ambos casos sin prometer un orden distinto al real.
5. `GET /productos` es público; `POST /pedidos` exige identidad. La diferencia de seguridad quedó explícita en cada operación.

La sintaxis YAML se validó con `npx --yes js-yaml docs/openapi.yaml` sin errores.

---

## 3. PR y versión

La versión de entrega es **v1.1.0**. El `package.json` venía en `0.1.0` como placeholder de pre-release; para la entrega se fija la línea `1.x`:

- **1.0.0** = catálogo de productos del Módulo 3.
- **1.1.0** = pedidos, control de acceso, refactors, catálogo web, CI y documentación.

Es un salto **MINOR** porque agrega funcionalidad de forma retrocompatible:

- `GET /productos` mantiene su contrato.
- `POST /pedidos` es un endpoint nuevo.
- Los `401`/`403` son el comportamiento esperado para solicitudes no autorizadas; no rompen a los clientes que envían la identidad correcta.
- El CI, el README y el CHANGELOG no cambian el runtime.

La rama de trabajo es `modulo5-ci` y el PR [#1](https://github.com/FacuHere/Feria_Andina_Demo/pull/1) ya está abierto contra `main`. **Nota operativa:** el remoto se inicializó en el Módulo 4 con `modulo4-calidad` como única rama; para esta entrega se creó `main` desde `modulo4-calidad` (`198498f`), de modo que el PR de M5 tenga una base estable.

---

## 4. Pipeline

`.github/workflows/ci.yml` se ejecuta en `pull_request` y `push` hacia `main` y `master`, y cumple con:

- `permissions: contents: read`.
- `actions/checkout@v4`.
- `actions/setup-node@v4` con Node.js 20, `cache: npm` y los tres `package-lock.json`.
- Steps: `npm ci`, `npm run typecheck`, `npm test`.

### Verificación local del pipeline

En el clon limpio se ejecutó exactamente la secuencia del workflow (`npm ci` → `typecheck` → `test`) y terminó en verde con **24/24 tests de API** y **21/21 de web**.

También se comprobó que el pipeline detecta fallos: se cambió temporalmente una expectativa de `201` a `200` en `api/src/pedidos/pedidos.test.ts` y `npm run check` falló con:

```text
Test Files  1 failed | 2 passed (3)
Tests       1 failed | 23 passed (24)
AssertionError: expected 201 to be 200
```

Al restaurar el test, la corrida volvió a verde con **24/24 + 21/21** en ese momento; con el carrito, la web pasó a **34/34**.

### Links de las corridas en GitHub

El PR [#1](https://github.com/FacuHere/Feria_Andina_Demo/pull/1) se abrió desde `modulo5-ci` hacia `main`. La primera corrida no se ejecutó porque el PR tenía un conflicto en `README.md`: GitHub no ejecuta workflows en PRs con conflictos. Se fusionó `main`, se resolvió el README y se actualizaron los triggers a `push` y `pull_request` para `main` y `master`.

| Corrida | Link | Commit | Estado |
|---|---|---|---|
| ❌ Rojo | [47462498208](https://github.com/FacuHere/Feria_Andina_Demo/actions/runs/47462498208) | `73f86e8` | `failure` — fallo controlado en `pedidos.test.ts` (`201`→`200`) |
| ✅ Verde | [47462604272](https://github.com/FacuHere/Feria_Andina_Demo/actions/runs/47462604272) | `e51af54` | `success` — revert del fallo controlado |

El fallo rojo fue intencional y se revirtió en el commit siguiente; el PR queda en verde. La suite actual, con el carrito incluido, es **24/24 tests de API + 34/34 de web**.

---

## 5. Automatizaciones

| Necesidad | Script npm | Comando IA | Decisión |
|---|---|---|---|
| Verificar tipos y tests | `npm run check` | — | **Script**: determinista, mismo comando local y en CI. |
| Descripción estructurada de PR | — | `/describir-pr` | **Comando IA**: resume qué cambia, por qué, cómo probarlo y riesgos; la revisión final es humana. |
| Actualizar el CHANGELOG | — | Asistido por IA | **Manual + IA**: se redacta con revisión humana; no se automatiza el release. |
| Auditar dependencias | `npm audit` | — | **Script**: se ejecuta manualmente en cada módulo. |
| Merge automático de PRs | — | — | ❌ **NO automatizar**: requiere revisión humana obligatoria. |
| Deploy automático | — | — | Fuera del alcance del Módulo 5. |

La automatización se concentra en lo repetible y verificable. El merge y el deploy quedan deliberadamente fuera del pipeline para no saltar la revisión humana.

---

## 6. Commits del Módulo 5

| Hash | Mensaje |
|---|---|
| `cb128f1` | `docs(m5): agregar README verificado y especificación OpenAPI v3` |
| `c41739c` | `ci(m5): configurar pipeline de GitHub Actions en ci.yml` |
| `549e50d` | `chore(m5): agregar script check, comando /describir-pr y CHANGELOG v1.1.0` |
| `fb138cf` | `ci(m5): ejecutar workflow en push y pull_request hacia main y master` |
| `8109779` | `feat(web): agregar carrito de compras y confirmacion de pedidos` |
| `73f86e8` | `test(m5): forzar fallo controlado para verificar el pipeline` |
| `e51af54` | `Revert "test(m5): forzar fallo controlado para verificar el pipeline"` |
| _este archivo_ | `docs(m5): registrar corridas roja y verde del PR #1` |

---

## 7. Verificación final

```text
npm run check:  OK
npm run verify: OK
API:            24/24 tests
Web:            34/34 tests
Typecheck:      OK
npm audit:      0 vulnerabilities (api y web, producción)
```
