# API de pedidos de Feria Andina

Propuesta para revisión del equipo.

## 1. Modelo de datos

| Entidad | Campos principales | Relación |
|---|---|---|
| Cooperativa | `id`, `nombre` | Tiene muchos productos y puede recibir muchos pedidos. |
| Producto | `id`, `cooperativaId`, `nombre`, `precio`, `stock` | Pertenece a una cooperativa. |
| Pedido | `id`, `cooperativaId`, `estado` | Pertenece a una cooperativa y tiene uno o más ítems. |
| ItemPedido | `id`, `pedidoId`, `productoId`, `cantidad` | Vincula el pedido con un producto y guarda la cantidad solicitada. |

Cada pedido corresponde a una sola cooperativa. Todos sus productos deben pertenecer a esa cooperativa.

## 2. Contrato de endpoints

| Método y ruta | Datos de entrada | Respuesta exitosa | Errores |
|---|---|---|---|
| `POST /pedidos` | Cabecera `x-cooperativa-id` con la cooperativa autenticada y cuerpo con `cooperativaId` e `items`. Cada ítem lleva `productoId` y `cantidad`. | `201` con el `id` del pedido creado. | `400` por datos inválidos, pedido vacío o producto de otra cooperativa. `401` si falta la identificación. `403` si el `cooperativaId` no coincide con la cooperativa autenticada. `404` si la cooperativa o un producto no existe. `409` si falta stock. |
| `GET /pedidos/:id` | `id` en la ruta. | `200` con el pedido, su estado y sus ítems. | `400` si el ID es inválido. `404` si el pedido no existe. |
| `PATCH /pedidos/:id/estado` | `id` en la ruta y `estado` en el cuerpo. | `200` con el pedido actualizado. | `400` si el ID o el estado es inválido. `404` si el pedido no existe. |

## 3. Estructura en Express

| Archivo propuesto | Responsabilidad |
|---|---|
| `api/src/rutas/pedidos.routes.ts` | Registra las tres rutas y conecta sus validaciones y controladores. |
| `api/src/validaciones/pedidos.validaciones.ts` | Valida los parámetros y el cuerpo de las solicitudes. |
| `api/src/controladores/pedidos.controller.ts` | Llama al servicio y devuelve la respuesta HTTP definida en el contrato. |
| `api/src/servicios/pedidos.service.ts` | Aplica las reglas de negocio y realiza las operaciones sobre los pedidos. |

## 4. Validaciones y errores

| Endpoint | Qué se comprueba | Dónde | Código si falla |
|---|---|---|---|
| `POST /pedidos` | El cuerpo es válido, los IDs son enteros positivos, `items` tiene al menos un elemento y cada cantidad es un entero positivo. | Validaciones | `400` |
| `POST /pedidos` | La cooperativa y los productos existen. | Servicio | `404` |
| `POST /pedidos` | Todos los productos pertenecen a la cooperativa del pedido. | Servicio | `400` |
| `POST /pedidos` | Hay stock para la cantidad total solicitada de cada producto, incluso si aparece en varios ítems. | Servicio | `409` |
| `GET /pedidos/:id` | El ID representa un entero positivo. | Validaciones | `400` |
| `GET /pedidos/:id` | El pedido existe. | Servicio | `404` |
| `PATCH /pedidos/:id/estado` | El ID representa un entero positivo y el cuerpo incluye un estado aceptado. | Validaciones | `400` |
| `PATCH /pedidos/:id/estado` | El pedido existe. | Servicio | `404` |

Los errores se devuelven como JSON con un campo `error`. Por ejemplo, un `409` puede devolver `{"error":"Stock insuficiente para el producto solicitado"}`.

**Regla de estado propuesta para revisar.** El pedido se crea en `pendiente`. El `PATCH` permite marcarlo como `preparado`. Si se repite esa solicitud, devuelve `200` y el pedido sigue preparado. Enviar `pendiente` como destino devuelve `400`.

## 5. Seguridad de acceso

`POST /pedidos` exige la cabecera `x-cooperativa-id` con un entero positivo. El valor debe coincidir con el `cooperativaId` del cuerpo; si no coincide, responde `403`. Si falta o es inválido, responde `401`.

Esta cabecera simula la identidad que en producción debe entregar un middleware de autenticación (JWT o sesión validada). El cliente no debe poder elegir libremente la cooperativa: el servidor debe tomar el ID del token o de la sesión, no del cuerpo. Nunca se debe confiar en una cabecera enviada directamente por el navegador.

`GET /productos` se mantiene como catálogo público de solo lectura. Si el catálogo debe ser privado por cooperativa, se debe aplicar el mismo middleware y comparar el `cooperativaId` de la query con el autenticado.
