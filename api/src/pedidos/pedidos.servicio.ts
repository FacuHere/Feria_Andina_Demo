import { conTransaccion } from "../db";
import {
  ErrorRecursoNoEncontrado,
  agruparCantidadesPorProducto,
  validarProductosDelPedido,
  type ItemPedidoEntrada,
} from "./pedidos.reglas";
import {
  bloquearProductos,
  existeCooperativa,
  insertarItemsYDescontarStock,
  insertarPedido,
} from "./pedidos.repositorio";

/**
 * Resultado del alta de un pedido.
 */
export interface PedidoCreado {
  id: number;
}

/**
 * Crea un pedido y descuenta el stock de sus productos.
 *
 * La operación se ejecuta dentro de `conTransaccion`, que centraliza el
 * `BEGIN`, el `COMMIT`/`ROLLBACK` y la liberación de la conexión. Las
 * consultas y escrituras quedan encapsuladas en `pedidos.repositorio.ts`:
 * 1. Verifica que la cooperativa exista.
 * 2. Bloquea las filas de los productos con `FOR UPDATE`, en orden de ID,
 *    para que dos pedidos concurrentes no vendan el mismo stock.
 * 3. Valida pertenencia a la cooperativa y stock total por producto.
 * 4. Inserta el pedido y sus ítems y descuenta el stock.
 * 5. Confirma la transacción; ante cualquier error, `conTransaccion`
 *    revierte y conserva el error original.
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
  return conTransaccion(async (cliente) => {
    if (!(await existeCooperativa(cliente, cooperativaId))) {
      throw new ErrorRecursoNoEncontrado("Cooperativa no encontrada");
    }

    const cantidades = agruparCantidadesPorProducto(items);
    const productos = await bloquearProductos(cliente, [
      ...cantidades.keys(),
    ]);

    validarProductosDelPedido(items, productos, cooperativaId);

    const pedidoId = await insertarPedido(cliente, cooperativaId);
    await insertarItemsYDescontarStock(cliente, pedidoId, cantidades);

    return { id: pedidoId };
  });
}
