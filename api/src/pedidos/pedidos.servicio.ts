import { pool } from "../db";
import {
  ErrorRecursoNoEncontrado,
  agruparCantidadesPorProducto,
  validarProductosDelPedido,
  type ItemPedidoEntrada,
  type ProductoPedido,
} from "./pedidos.reglas";

/**
 * Resultado del alta de un pedido.
 */
export interface PedidoCreado {
  id: number;
}

interface ProductoFila {
  id: number | string;
  cooperativa_id: number | string;
  stock: number | string;
}

interface PedidoFila {
  id: number | string;
}

/**
 * Crea un pedido y descuenta el stock de sus productos.
 *
 * La operación se ejecuta dentro de una transacción manual:
 * 1. Verifica que la cooperativa exista.
 * 2. Bloquea las filas de los productos con `FOR UPDATE`, en orden de ID,
 *    para que dos pedidos concurrentes no vendan el mismo stock.
 * 3. Valida pertenencia a la cooperativa y stock total por producto.
 * 4. Inserta el pedido y sus ítems y descuenta el stock.
 * 5. Confirma la transacción; ante cualquier error, revierte y conserva
 *    el error original.
 *
 * @param cooperativaId Cooperativa que realiza el pedido.
 * @param items Ítems ya validados del pedido.
 * @returns El ID del pedido creado.
 * @throws {ErrorRecursoNoEncontrado} Si la cooperativa o un producto no existe.
 * @throws {ErrorPedidoInvalido} Si un producto es de otra cooperativa.
 * @throws {ErrorStockInsuficiente} Si no hay stock suficiente.
 */
export async function crearPedido(
  cooperativaId: number,
  items: ItemPedidoEntrada[],
): Promise<PedidoCreado> {
  const cliente = await pool.connect();

  try {
    await cliente.query("BEGIN");

    const cooperativa = await cliente.query(
      "SELECT id FROM cooperativas WHERE id = $1",
      [cooperativaId],
    );

    if ((cooperativa.rowCount ?? 0) === 0) {
      throw new ErrorRecursoNoEncontrado("Cooperativa no encontrada");
    }

    const idsProductos = [...new Set(items.map((item) => item.productoId))];

    const productos = await cliente.query(
      `SELECT id, cooperativa_id, stock
       FROM productos
       WHERE id = ANY($1::int[])
       ORDER BY id
       FOR UPDATE`,
      [idsProductos],
    );

    const productosPedido: ProductoPedido[] = (
      productos.rows as ProductoFila[]
    ).map((fila) => ({
      id: Number(fila.id),
      cooperativaId: Number(fila.cooperativa_id),
      stock: Number(fila.stock),
    }));

    validarProductosDelPedido(items, productosPedido, cooperativaId);

    const pedido = await cliente.query(
      `INSERT INTO pedidos (cooperativa_id, estado)
       VALUES ($1, 'pendiente')
       RETURNING id`,
      [cooperativaId],
    );

    const filaPedido = pedido.rows[0] as PedidoFila | undefined;

    if (!filaPedido) {
      throw new Error("No se pudo obtener el id del pedido creado");
    }

    const pedidoId = Number(filaPedido.id);
    const cantidades = [...agruparCantidadesPorProducto(items)];

    for (const [productoId, cantidad] of cantidades) {
      await cliente.query(
        `INSERT INTO items_pedido (pedido_id, producto_id, cantidad)
         VALUES ($1, $2, $3)`,
        [pedidoId, productoId, cantidad],
      );

      await cliente.query(
        `UPDATE productos
         SET stock = stock - $2
         WHERE id = $1`,
        [productoId, cantidad],
      );
    }

    await cliente.query("COMMIT");
    return { id: pedidoId };
  } catch (error) {
    try {
      await cliente.query("ROLLBACK");
    } catch {
      // El error original es más relevante que un fallo del rollback.
    }

    throw error;
  } finally {
    cliente.release();
  }
}
