import type { Producto } from "./catalogoSlice";
import estilos from "./TarjetaProducto.module.css";

interface TarjetaProductoProps {
  producto: Producto;
  onAgregar?: () => void;
}

const formateadorPrecio = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

/**
 * Formatea un precio numérico en pesos argentinos, sin decimales.
 *
 * @param precio Precio en pesos.
 * @returns Precio formateado, por ejemplo `$ 1.500`.
 */
function formatearPrecio(precio: number): string {
  return formateadorPrecio.format(precio);
}

/**
 * Tarjeta de presentación de un producto del catálogo.
 * Si el stock es cero, muestra "Sin stock" y omite el precio.
 *
 * @param props.producto Producto a mostrar.
 * @param props.onAgregar Acción al agregar el producto al carrito.
 */
export function TarjetaProducto({
  producto,
  onAgregar,
}: TarjetaProductoProps) {
  const sinStock = producto.stock === 0;

  return (
    <article className={estilos.tarjeta}>
      <h3 className={estilos.nombre}>{producto.nombre}</h3>

      {sinStock ? (
        <p className={estilos.sinStock}>Sin stock</p>
      ) : (
        <p className={estilos.precio}>{formatearPrecio(producto.precio)}</p>
      )}

      <p className={estilos.stock}>Stock: {producto.stock}</p>
      <p className={estilos.categoria}>{producto.categoria}</p>

      <button
        type="button"
        className={estilos.agregar}
        onClick={onAgregar}
        disabled={sinStock}
      >
        + Agregar al carrito
      </button>
    </article>
  );
}
