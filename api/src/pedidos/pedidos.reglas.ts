/**
 * Reglas de negocio puras para el alta de pedidos.
 *
 * Estas funciones no acceden a la base de datos: validan la forma del
 * cuerpo, agrupan cantidades y calculan el stock resultante. El servicio
 * las usa dentro de una transacción para que la validación y el descuento
 * de stock sean consistentes.
 */

/**
 * Ítem que llega en el cuerpo de `POST /pedidos`.
 */
export interface ItemPedidoEntrada {
  productoId: number;
  cantidad: number;
}

/**
 * Cuerpo ya validado de `POST /pedidos`.
 */
export interface CuerpoPedido {
  cooperativaId: number;
  items: ItemPedidoEntrada[];
}

/**
 * Producto con los datos necesarios para validar un pedido.
 */
export interface ProductoPedido {
  id: number;
  cooperativaId: number;
  stock: number;
}

/**
 * Error de validación del pedido. La ruta lo traduce a HTTP 400.
 */
export class ErrorPedidoInvalido extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "ErrorPedidoInvalido";
  }
}

/**
 * Error de stock insuficiente. La ruta lo traduce a HTTP 409.
 *
 * El mensaje público es genérico; los detalles quedan disponibles en las
 * propiedades para registrarlos en el log sin exponerlos al cliente.
 */
export class ErrorStockInsuficiente extends Error {
  readonly productoId: number;
  readonly solicitado: number;
  readonly disponible: number;

  constructor(productoId: number, solicitado: number, disponible: number) {
    super("Stock insuficiente para el producto solicitado");
    this.name = "ErrorStockInsuficiente";
    this.productoId = productoId;
    this.solicitado = solicitado;
    this.disponible = disponible;
  }
}

/**
 * Error para recursos que no existen. La ruta lo traduce a HTTP 404.
 */
export class ErrorRecursoNoEncontrado extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "ErrorRecursoNoEncontrado";
  }
}

/**
 * Comprueba si un valor es un entero positivo seguro.
 *
 * Se usa para IDs y cantidades: descarta `null`, strings, decimales,
 * `NaN`, `Infinity`, negativos y cero.
 *
 * @param valor Valor a comprobar.
 * @returns `true` si es un entero mayor que cero y seguro para JavaScript.
 */
export function esEnteroPositivo(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isSafeInteger(valor) && valor > 0;
}

/**
 * Valida y normaliza el cuerpo de `POST /pedidos`.
 *
 * @param cuerpo Cuerpo recibido en `req.body`, sin tipar.
 * @returns El cuerpo validado con `cooperativaId` e `items`.
 * @throws {ErrorPedidoInvalido} Si el cuerpo, el ID o los ítems no son válidos.
 */
export function validarCuerpoPedido(cuerpo: unknown): CuerpoPedido {
  if (typeof cuerpo !== "object" || cuerpo === null) {
    throw new ErrorPedidoInvalido("El cuerpo del pedido debe ser un objeto");
  }

  const datos = cuerpo as Record<string, unknown>;
  const cooperativaId = datos.cooperativaId;

  if (!esEnteroPositivo(cooperativaId)) {
    throw new ErrorPedidoInvalido("cooperativaId debe ser un entero positivo");
  }

  return {
    cooperativaId,
    items: validarItemsPedido(datos.items),
  };
}

/**
 * Valida y normaliza la lista de ítems del pedido.
 *
 * @param items Valor recibido en `items`.
 * @returns Los ítems con `productoId` y `cantidad` como enteros positivos.
 * @throws {ErrorPedidoInvalido} Si la lista está vacía o algún ítem es inválido.
 */
export function validarItemsPedido(items: unknown): ItemPedidoEntrada[] {
  if (!Array.isArray(items) || items.length === 0) {
    throw new ErrorPedidoInvalido(
      "items debe ser un arreglo con al menos un elemento",
    );
  }

  return items.map((item, indice) => {
    if (typeof item !== "object" || item === null) {
      throw new ErrorPedidoInvalido(`items[${indice}] debe ser un objeto`);
    }

    const datos = item as Record<string, unknown>;
    const productoId = datos.productoId;
    const cantidad = datos.cantidad;

    if (!esEnteroPositivo(productoId)) {
      throw new ErrorPedidoInvalido(
        `items[${indice}].productoId debe ser un entero positivo`,
      );
    }

    if (!esEnteroPositivo(cantidad)) {
      throw new ErrorPedidoInvalido(
        `items[${indice}].cantidad debe ser un entero positivo`,
      );
    }

    return { productoId, cantidad };
  });
}

/**
 * Agrupa las cantidades por producto.
 *
 * Si el mismo producto aparece en varios ítems, las cantidades se suman.
 * Es clave para validar el stock total y no solo el de cada línea.
 *
 * @param items Ítems validados del pedido.
 * @returns Mapa de `productoId` a cantidad total solicitada.
 */
export function agruparCantidadesPorProducto(
  items: ItemPedidoEntrada[],
): Map<number, number> {
  const cantidades = new Map<number, number>();

  for (const item of items) {
    cantidades.set(
      item.productoId,
      (cantidades.get(item.productoId) ?? 0) + item.cantidad,
    );
  }

  return cantidades;
}

/**
 * Calcula el stock que quedaría después de reservar los ítems.
 *
 * @param stockPorProducto Stock actual por producto.
 * @param items Ítems validados del pedido.
 * @returns Un mapa nuevo con el stock restante por producto.
 * @throws {ErrorStockInsuficiente} Si algún producto no tiene stock suficiente.
 */
export function calcularStockRestante(
  stockPorProducto: ReadonlyMap<number, number>,
  items: ItemPedidoEntrada[],
): Map<number, number> {
  const cantidades = agruparCantidadesPorProducto(items);
  const restante = new Map(stockPorProducto);

  for (const [productoId, cantidad] of cantidades) {
    const disponible = restante.get(productoId) ?? 0;

    if (cantidad > disponible) {
      throw new ErrorStockInsuficiente(productoId, cantidad, disponible);
    }

    restante.set(productoId, disponible - cantidad);
  }

  return restante;
}

/**
 * Valida que los productos existan, pertenezcan a la cooperativa y tengan
 * stock suficiente para la cantidad total solicitada.
 *
 * @param items Ítems validados del pedido.
 * @param productos Productos obtenidos de la base de datos.
 * @param cooperativaId Cooperativa a la que debe pertenecer el pedido.
 * @throws {ErrorRecursoNoEncontrado} Si falta algún producto.
 * @throws {ErrorPedidoInvalido} Si algún producto es de otra cooperativa.
 * @throws {ErrorStockInsuficiente} Si no hay stock suficiente.
 */
export function validarProductosDelPedido(
  items: ItemPedidoEntrada[],
  productos: ProductoPedido[],
  cooperativaId: number,
): void {
  const productosPorId = new Map(
    productos.map((producto) => [producto.id, producto]),
  );

  for (const item of items) {
    const producto = productosPorId.get(item.productoId);

    if (!producto) {
      throw new ErrorRecursoNoEncontrado(
        `Producto ${item.productoId} no encontrado`,
      );
    }

    if (producto.cooperativaId !== cooperativaId) {
      throw new ErrorPedidoInvalido(
        `El producto ${item.productoId} no pertenece a la cooperativa ${cooperativaId}`,
      );
    }
  }

  const stockPorProducto = new Map(
    productos.map((producto) => [producto.id, producto.stock]),
  );

  calcularStockRestante(stockPorProducto, items);
}
