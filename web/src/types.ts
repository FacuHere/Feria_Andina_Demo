/** Producto disponible en el catálogo de una cooperativa. */
export interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  categoria: string;
}

/** Producto seleccionado para incluir en un pedido. */
export interface ItemCarrito {
  productoId: number;
  nombre: string;
  precio: number;
  cantidad: number;
  stock: number;
}
