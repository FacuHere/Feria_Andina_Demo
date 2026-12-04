import { Pool, type PoolClient } from "pg";

/**
 * Pool de conexiones a PostgreSQL.
 * La cadena de conexión se toma de `DATABASE_URL`; si no está definida,
 * `pg` usa las variables estándar de PostgreSQL (PGHOST, PGUSER, etc.).
 */
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

/**
 * Ejecuta una operación dentro de una transacción.
 *
 * Centraliza el ciclo `BEGIN → COMMIT/ROLLBACK → release` para que los
 * servicios no repitan el boilerplate. Si la operación falla, revierte la
 * transacción y conserva el error original. Si el rollback también falla,
 * registra ese error sin ocultar el primero.
 *
 * @param operacion Función que recibe el cliente transaccional.
 * @returns El resultado de la operación.
 */
export async function conTransaccion<T>(
  operacion: (cliente: PoolClient) => Promise<T>,
): Promise<T> {
  const cliente = await pool.connect();

  try {
    await cliente.query("BEGIN");
    const resultado = await operacion(cliente);
    await cliente.query("COMMIT");
    return resultado;
  } catch (error) {
    try {
      await cliente.query("ROLLBACK");
    } catch (errorRollback) {
      console.error("Falló el rollback de la transacción:", errorRollback);
    }

    throw error;
  } finally {
    cliente.release();
  }
}
