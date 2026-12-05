import { Pool, type PoolClient, type PoolConfig } from "pg";

/**
 * Construye la configuración del pool.
 *
 * Prioriza `DATABASE_URL`; si no está definida, usa las variables `DB_*`
 * del archivo `api/.env`. Si tampoco existen, deja que `pg` aplique sus
 * valores por defecto y las variables estándar `PG*`.
 *
 * @returns Configuración lista para `new Pool`.
 */
function crearConfiguracion(): PoolConfig {
  if (process.env.DATABASE_URL) {
    return { connectionString: process.env.DATABASE_URL };
  }

  if (process.env.DB_HOST || process.env.DB_NAME) {
    return {
      host: process.env.DB_HOST ?? "localhost",
      port: Number(process.env.DB_PORT ?? 5432),
      user: process.env.DB_USER ?? "postgres",
      password: process.env.DB_PASSWORD ?? "postgres",
      database: process.env.DB_NAME ?? "feria_andina",
    };
  }

  return {};
}

/**
 * Pool de conexiones a PostgreSQL.
 */
export const pool = new Pool(crearConfiguracion());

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
