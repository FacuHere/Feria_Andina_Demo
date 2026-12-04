import type { NextFunction, Request, Response } from "express";

declare global {
  namespace Express {
    interface Locals {
      cooperativaId?: number;
    }
  }
}

/**
 * Cabecera que identifica a la cooperativa autenticada.
 *
 * En este ejercicio la identidad se simula con una cabecera para poder
 * probar el control de acceso sin montar un sistema de login completo.
 * En producción, este valor debe provenir de un JWT o de una sesión
 * validada por un middleware de autenticación; nunca debe confiarse en
 * una cabecera enviada directamente por el cliente.
 */
export const CABECERA_COOPERATIVA = "x-cooperativa-id";

/**
 * Convierte un valor en un entero positivo seguro.
 *
 * Se usa para IDs y cantidades: descarta `null`, strings no numéricos,
 * decimales, `NaN`, `Infinity`, negativos y cero.
 *
 * @param valor Valor a comprobar.
 * @returns El entero positivo o `null` si el valor no es válido.
 */
export function leerEnteroPositivo(valor: unknown): number | null {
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
 * Middleware que exige una cooperativa autenticada.
 *
 * Lee la cabecera `x-cooperativa-id`, valida que sea un entero positivo
 * y deja el valor en `res.locals.cooperativaId`. Si falta o es inválida,
 * responde 401 y no ejecuta el resto de la cadena.
 *
 * @param req Solicitud HTTP.
 * @param res Respuesta HTTP.
 * @param next Siguiente middleware.
 */
export function requerirCooperativaAutenticada(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const cooperativaId = leerEnteroPositivo(req.header(CABECERA_COOPERATIVA));

  if (cooperativaId === null) {
    res.status(401).json({ error: "Cooperativa no autenticada" });
    return;
  }

  res.locals.cooperativaId = cooperativaId;
  next();
}

/**
 * Obtiene la cooperativa autenticada que dejó el middleware.
 *
 * @param res Respuesta HTTP.
 * @returns El ID de la cooperativa autenticada.
 * @throws {Error} Si el middleware de autenticación no se ejecutó antes.
 */
export function obtenerCooperativaAutenticada(res: Response): number {
  const cooperativaId = res.locals.cooperativaId;

  if (cooperativaId === undefined) {
    throw new Error("No se estableció la cooperativa autenticada");
  }

  return cooperativaId;
}

/**
 * Comprueba que la cooperativa autenticada coincida con la solicitada.
 *
 * Si no coinciden, responde 403 con un mensaje genérico. Se usa antes de
 * llamar al servicio para evitar que un cliente opere sobre otra
 * cooperativa (IDOR / BOLA).
 *
 * @param res Respuesta HTTP con la cooperativa autenticada.
 * @param cooperativaSolicitada Cooperativa indicada en el cuerpo o la ruta.
 * @returns `true` si coincide; `false` si ya se respondió con 403.
 */
export function autorizarCooperativa(
  res: Response,
  cooperativaSolicitada: number,
): boolean {
  const cooperativaAutenticada = obtenerCooperativaAutenticada(res);

  if (cooperativaSolicitada !== cooperativaAutenticada) {
    res.status(403).json({
      error: "No autorizado para operar sobre otra cooperativa",
    });
    return false;
  }

  return true;
}
