import { useEffect } from "react";
import { agregarProducto } from "../carrito/carritoSlice";
import { useAppDispatch, useAppSelector } from "../hooks";
import { obtenerProductos } from "./catalogoSlice";
import { TarjetaProducto } from "./TarjetaProducto";
import estilos from "./Catalogo.module.css";

interface CatalogoProps {
  cooperativaId: number;
}

/**
 * Pantalla del catálogo de productos de una cooperativa.
 * Carga los productos al montar y cuando cambia la cooperativa.
 *
 * @param props.cooperativaId Identificador de la cooperativa.
 */
export function Catalogo({ cooperativaId }: CatalogoProps) {
  const dispatch = useAppDispatch();
  const { productos, cargando, error } = useAppSelector(
    (state) => state.catalogo,
  );

  useEffect(() => {
    void dispatch(obtenerProductos(cooperativaId));
  }, [dispatch, cooperativaId]);

  if (cargando) {
    return <p role="status">Cargando productos...</p>;
  }

  if (error) {
    return <p role="alert">{error}</p>;
  }

  if (productos.length === 0) {
    return <p>No hay productos disponibles.</p>;
  }

  return (
    <section className={estilos.catalogo} aria-labelledby="titulo-catalogo">
      <h2 id="titulo-catalogo" className={estilos.titulo}>
        Catálogo
      </h2>
      <ul className={estilos.lista}>
        {productos.map((producto) => (
          <li key={producto.id} className={estilos.item}>
            <TarjetaProducto
              producto={producto}
              onAgregar={() => dispatch(agregarProducto(producto))}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
