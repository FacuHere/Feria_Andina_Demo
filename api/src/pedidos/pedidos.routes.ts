import { Router, type Request, type Response } from "express";
import {
  autorizarCooperativa,
  obtenerCooperativaAutenticada,
  requerirCooperativaAutenticada,
} from "../seguridad";
import {
  ErrorPedidoInvalido,
  ErrorRecursoNoEncontrado,
  ErrorStockInsuficiente,
  validarCuerpoPedido,
  type CuerpoPedido,
} from "./pedidos.reglas";
import { crearPedido } from "./pedidos.servicio";

export const pedidosRouter = Router();

/**
 * Valida el cuerpo del pedido y, si es inválido, envía la respuesta 400.
 *
 * @param req Solicitud HTTP.
 * @param res Respuesta HTTP.
 * @returns El cuerpo validado o `null` si ya se respondió con error.
 */
function validarCuerpoOResponder(
  req: Request,
  res: Response,
): CuerpoPedido | null {
  try {
    return validarCuerpoPedido(req.body as unknown);
  } catch (error) {
    if (error instanceof ErrorPedidoInvalido) {
      res.status(400).json({ error: error.message });
    } else {
      console.error("Error al validar el pedido:", error);
      res.status(500).json({ error: "No se pudo crear el pedido" });
    }

    return null;
  }
}

/**
 * POST /pedidos
 *
 * Crea un pedido para la cooperativa autenticada. La identidad se toma
 * de la cabecera `x-cooperativa-id` y debe coincidir con el
 * `cooperativaId` del cuerpo. El cuerpo debe incluir `cooperativaId` e
 * `items` con `productoId` y `cantidad`.
 *
 * Respuestas:
 * - `201` con `{ id }` si el pedido se crea.
 * - `400` si el cuerpo es inválido o un producto es de otra cooperativa.
 * - `401` si falta la identificación de la cooperativa autenticada.
 * - `403` si intenta operar sobre otra cooperativa.
 * - `404` si la cooperativa o un producto no existe.
 * - `409` si no hay stock suficiente.
 * - `500` genérico ante errores internos.
 */
pedidosRouter.post(
  "/pedidos",
  requerirCooperativaAutenticada,
  async (req: Request, res: Response) => {
    const cuerpo = validarCuerpoOResponder(req, res);

    if (cuerpo === null) {
      return;
    }

    if (!autorizarCooperativa(res, cuerpo.cooperativaId)) {
      return;
    }

    try {
      const pedido = await crearPedido(
        obtenerCooperativaAutenticada(res),
        cuerpo.items,
      );
      res.status(201).json(pedido);
    } catch (error) {
      if (error instanceof ErrorPedidoInvalido) {
        res.status(400).json({ error: error.message });
        return;
      }

      if (error instanceof ErrorRecursoNoEncontrado) {
        res.status(404).json({ error: error.message });
        return;
      }

      if (error instanceof ErrorStockInsuficiente) {
        res.status(409).json({ error: error.message });
        return;
      }

      console.error("Error al crear el pedido:", error);
      res.status(500).json({ error: "No se pudo crear el pedido" });
    }
  },
);
