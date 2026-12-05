import { cargarProductos } from "../catalogo/catalogoSlice";
import { useAppDispatch, useAppSelector } from "../hooks";
import {
  cambiarCantidad,
  confirmarPedido,
  quitarDelCarrito,
  resetearEstadoEnvio,
  seleccionarTotalCarrito,
} from "./carritoSlice";
import estilos from "./Carrito.module.css";

interface CarritoProps {
  cooperativaId?: number;
}

/**
 * Carrito de compras del comprador.
 *
 * Arma el pedido con los ítems del carrito y lo confirma contra
 * `POST /pedidos`. Si la API responde 201, vacía el carrito y refresca el
 * catálogo para reflejar el stock descontado.
 */
export function Carrito({ cooperativaId = 1 }: CarritoProps) {
  const dispatch = useAppDispatch();
  const items = useAppSelector((state) => state.carrito.items);
  const total = useAppSelector(seleccionarTotalCarrito);
  const { estadoEnvio, mensajeError, pedidoIdRealizado } = useAppSelector(
    (state) => state.carrito,
  );
  const enviando = estadoEnvio === "enviando";

  async function manejarConfirmacion() {
    if (!items.length || enviando) return;
    dispatch(resetearEstadoEnvio());
    const resultado = await dispatch(confirmarPedido(cooperativaId));
    if (confirmarPedido.fulfilled.match(resultado)) {
      void dispatch(cargarProductos(cooperativaId));
    }
  }

  return (
    <aside className={estilos.carrito} aria-labelledby="titulo-carrito">
      <h2 id="titulo-carrito" className={estilos.titulo}>
        Tu pedido
      </h2>

      {items.length === 0 ? (
        <p className={estilos.vacio}>Agregá productos del catálogo.</p>
      ) : (
        <>
          <ul className={estilos.lista}>
            {items.map((item) => (
              <li key={item.productoId} className={estilos.item}>
                <div className={estilos.itemInfo}>
                  <span className={estilos.nombre}>{item.nombre}</span>
                  <span className={estilos.precio}>
                    ${item.precio.toLocaleString("es-AR")}
                  </span>
                </div>

                <div className={estilos.controles}>
                  <button
                    type="button"
                    className={estilos.cantidad}
                    onClick={() =>
                      dispatch(
                        cambiarCantidad({
                          productoId: item.productoId,
                          cantidad: item.cantidad - 1,
                        }),
                      )
                    }
                    aria-label={`Quitar una unidad de ${item.nombre}`}
                  >
                    −
                  </button>

                  <span
                    className={estilos.numero}
                    aria-label={`Cantidad de ${item.nombre}`}
                  >
                    {item.cantidad}
                  </span>

                  <button
                    type="button"
                    className={estilos.cantidad}
                    onClick={() =>
                      dispatch(
                        cambiarCantidad({
                          productoId: item.productoId,
                          cantidad: item.cantidad + 1,
                        }),
                      )
                    }
                    disabled={item.cantidad >= item.stock}
                    aria-label={`Agregar una unidad de ${item.nombre}`}
                  >
                    +
                  </button>

                  <button
                    type="button"
                    className={estilos.quitar}
                    onClick={() => dispatch(quitarDelCarrito(item.productoId))}
                  >
                    Quitar
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <p className={estilos.total}>
            Subtotal: <strong>${total.toLocaleString("es-AR")}</strong>
          </p>

          <button
            type="button"
            className={estilos.confirmar}
            onClick={() => void manejarConfirmacion()}
            disabled={enviando || items.length === 0}
          >
            {enviando ? "Confirmando..." : "Confirmar pedido"}
          </button>
        </>
      )}

      {estadoEnvio === "exito" && pedidoIdRealizado !== null && (
        <p className={estilos.exito} role="status">
          ¡Pedido #{pedidoIdRealizado} creado con éxito!
        </p>
      )}

      {estadoEnvio === "error" && mensajeError && (
        <p className={estilos.error} role="alert">
          {mensajeError === "Sin stock suficiente para uno de los productos"
            ? "Error: Sin stock suficiente para uno de los productos"
            : mensajeError}
        </p>
      )}
    </aside>
  );
}
