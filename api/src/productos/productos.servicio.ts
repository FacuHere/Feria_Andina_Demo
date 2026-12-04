import { pool } from "../db";

/**
 * Producto que consume el catálogo del frontend.
 * Coincide con las columnas seleccionadas en la consulta.
 */
export interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  categoria: string;
}

interface ProductoFila {
  id: number;
  nombre: string;
  precio: number | string;
  stock: number;
  categoria: string;
}

const PRODUCTOS_POR_PAGINA = 20;

/**
 * Obtiene una página de productos de una cooperativa.
 *
 * La consulta usa parámetros de PostgreSQL (`$1`, `$2`) para evitar
 * inyección SQL y selecciona solo las columnas que usa el frontend.
 *
 * @param cooperativaId Identificador de la cooperativa.
 * @param pagina Número de página, empezando en 1.
 * @returns Productos de la página solicitada; arreglo vacío si no hay resultados.
 */
export async function listarProductosPorCooperativa(
  cooperativaId: number,
  pagina: number,
): Promise<Producto[]> {
  const offset = (pagina - 1) * PRODUCTOS_POR_PAGINA;

  const { rows } = await pool.query(
    `SELECT id, nombre, precio, stock, categoria
     FROM productos
     WHERE cooperativa_id = $1
     ORDER BY id
     LIMIT 20 OFFSET $2`,
    [cooperativaId, offset],
  );

  const filas = rows as ProductoFila[];

  return filas.map((fila) => ({
    id: fila.id,
    nombre: fila.nombre,
    // `pg` devuelve NUMERIC como string; el contrato del frontend usa number.
    precio: Number(fila.precio),
    stock: fila.stock,
    categoria: fila.categoria,
  }));
}
