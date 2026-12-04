import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/**
 * Configuración de Vite para la web de Feria Andina.
 * El proxy redirige las llamadas de la API al backend Express en el puerto 3000.
 */
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/productos": "http://localhost:3000",
      "/pedidos": "http://localhost:3000",
    },
  },
});
