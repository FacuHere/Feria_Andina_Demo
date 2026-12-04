import { Router, type Request, type Response } from "express";
import { leerEnteroPositivo } from "../seguridad";
import { listarProductosPorCooperativa } from "./productos.servicio";

export const productosRouter = Router();

/**
 * GET /productos
 *
 * Lista los productos de una cooperativa con paginación fija de 20.
 * Valida `cooperativaId` (obligatorio) y `pagina` (opcional, por defecto 1)
 * antes de llamar al servicio. Responde 400 ante parámetros inválidos y
 * 500 con un mensaje genérico ante errores internos.
 */
productosRouter.get("/productos", async (req: Request, res: Response) => {
  const cooperativaId = leerEnteroPositivo(req.query.cooperativaId);

  if (cooperativaId === null) {
    return res.status(400).json({
      error: "cooperativaId es obligatorio y debe ser un entero positivo",
    });
  }

  const pagina =
    req.query.pagina === undefined ? 1 : leerEnteroPositivo(req.query.pagina);

  if (pagina === null) {
    return res.status(400).json({
      error: "pagina debe ser un entero positivo",
    });
  }

  try {
    const productos = await listarProductosPorCooperativa(
      cooperativaId,
      pagina,
    );
    res.status(200).json(productos);
  } catch (error) {
    console.error("Error al obtener los productos:", error);
    res.status(500).json({
      error: "No se pudieron obtener los productos",
    });
  }
});
