import express from "express";
import { productosRouter } from "./productos/productos.routes";

/**
 * Aplicación Express de Feria Andina.
 * Monta los routers de la API y el parser de JSON.
 */
export const app = express();

app.use(express.json());
app.use(productosRouter);
