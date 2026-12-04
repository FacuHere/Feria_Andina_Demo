import type { PoolClient } from "pg";
import type { ProductoPedido } from "./pedidos.reglas";

/**
 * Estado inicial de un pedido recién creado.
 */
const ESTADO_PENDIENTE = "pendiente";

interface ProductoFila {
  id: number | string;
  cooperativa_id: number | string;
  stock: number | string;
}

interface PedidoFila {
  id: number | string;
}

/**
 * Convierte una fila de PostgreSQL al modelo de dominio.
 *
 * `pg` puede devolver los enteros como `number` o como `string` según el
 * tipo de columna; el repositorio normaliza esa diferencia en un solo
 * lugar para que el servicio reciba siempre `ProductoPedido`.
 *
 * @param fila Fila obtenida de la tabla `productos`.
 * @returns El producto normalizado.
 */
function mapearProducto(fila: ProductoFila): ProductoPedido {
  return {
    id: Number(fila.id),
    cooperativaId: Number(fila.cooperativa_id),
    stock: Number(fila.stock),
  };
}

/**
 * Comprueba si una cooperativa existe.
 *
 * @param cliente Cliente transaccional de PostgreSQL.
 * @param cooperativaId Identificador de la cooperativa.
 * @returns `true` si existe; `false` en caso contrario.
 */
export async function existeCooperativa(
  cliente: PoolClient,
  cooperativaId: number,
): Promise<boolean> {
  const resultado = await cliente.query(
    "SELECT 1 FROM cooperativas WHERE id = $1",
    [cooperativaId],
  );

  return (resultado.rowCount ?? 0) > 0;
}

/**
 * Bloquea y obtiene los productos solicitados.
 *
 * Usa `FOR UPDATE` con `ORDER BY id` para que dos pedidos concurrentes
 * bloqueen las filas en el mismo orden y no puedan vender el mismo stock.
 *
 * @param cliente Cliente transaccional de PostgreSQL.
 * @param idsProductos Identificadores únicos de los productos.
 * @returns Los productos normalizados.
 */
export async function bloquearProductos(
  cliente: PoolClient,
  idsProductos: number[],
): Promise<ProductoPedido[]> {
  const resultado = await cliente.query(
    `SELECT id, cooperativa_id, stock
     FROM productos
     WHERE id = ANY($1::int[])
     ORDER BY id
     FOR UPDATE`,
    [idsProductos],
  );

  return (resultado.rows as ProductoFila[]).map(mapearProducto);
}

/**
 * Inserta el pedido y devuelve su identificador.
 *
 * @param cliente Cliente transaccional de PostgreSQL.
 * @param cooperativaId Cooperativa a la que pertenece el pedido.
 * @returns El ID del pedido creado.
 * @throws {Error} Si PostgreSQL no devuelve la fila insertada.
 */
export async function insertarPedido(
  cliente: PoolClient,
  cooperativaId: number,
): Promise<number> {
  const resultado = await cliente.query(
    `INSERT INTO pedidos (cooperativa_id, estado)
     VALUES ($1, $2)
     RETURNING id`,
    [cooperativaId, ESTADO_PENDIENTE],
  );

  const fila = resultado.rows[0] as PedidoFila | undefined;

  if (!fila) {
    throw new Error("No se pudo obtener el id del pedido creado");
  }

  return Number(fila.id);
}

/**
 * Inserta los ítems del pedido y descuenta el stock en dos operaciones.
 *
 * Usa `unnest` para enviar todos los pares producto/cantidad en una sola
 * consulta, en lugar de hacer dos consultas por cada producto.
 *
 * @param cliente Cliente transaccional de PostgreSQL.
 * @param pedidoId ID del pedido recién creado.
 * @param cantidades Cantidad total solicitada por producto.
 */
export async function insertarItemsYDescontarStock(
  cliente: PoolClient,
  pedidoId: number,
  cantidades: ReadonlyMap<number, number>,
): Promise<void> {
  const productos = [...cantidades.keys()];
  const cantidadesPorProducto = [...cantidades.values()];

  await cliente.query(
    `INSERT INTO items_pedido (pedido_id, producto_id, cantidad)
     SELECT $1::int, datos.producto_id, datos.cantidad
     FROM unnest($2::int[], $3::int[]) AS datos(producto_id, cantidad)`,
    [pedidoId, productos, cantidadesPorProducto],
  );

  await cliente.query(
    `UPDATE productos AS p
     SET stock = p.stock - datos.cantidad
     FROM unnest($1::int[], $2::int[]) AS datos(producto_id, cantidad)
     WHERE p.id = datos.producto_id`,
    [productos, cantidadesPorProducto],
  );
}
