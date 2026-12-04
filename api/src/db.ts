import { Pool } from "pg";

/**
 * Pool de conexiones a PostgreSQL.
 * La cadena de conexión se toma de `DATABASE_URL`; si no está definida,
 * `pg` usa las variables estándar de PostgreSQL (PGHOST, PGUSER, etc.).
 */
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});
