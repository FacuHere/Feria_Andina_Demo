import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";

try {
  // Ruta absoluta a api/.env, independiente del directorio de ejecución.
  loadEnvFile(fileURLToPath(new URL("../.env", import.meta.url)));
} catch {
  // El archivo .env es opcional: en producción las variables vienen del entorno.
}
