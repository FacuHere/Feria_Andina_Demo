import { Router, type Request, type Response } from "express";
import { listarProductosPorCooperativa } from "./productos.servicio";

export const productosRouter = Router();

/**
 * Convierte un valor de query string en un entero positivo.
 *
 * @param valor Valor recibido en `req.query`.
 * @returns El entero positivo o `null` si el valor no es válido.
 */
function leerEnteroPositivo(valor: unknown): number | null {
  if (typeof valor !== "string") {
    return null;
  }

  const texto = valor.trim();
  if (!/^\d+$/.test(texto)) {
    return null;
  }

  const numero = Number(texto);
  return Number.isSafeInteger(numero) && numero > 0 ? numero : null;
}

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
