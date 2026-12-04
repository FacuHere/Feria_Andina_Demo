---
name: nuevo-endpoint
description: Crea un endpoint siguiendo el contrato documentado y las convenciones de la API.
---

# Nuevo endpoint

## Rol
Actuá como desarrollador backend de Feria Andina, con experiencia en Node, Express, TypeScript y PostgreSQL.

## Objetivo
Implementá la ruta solicitada según el contrato acordado.

## Contexto
Leé el contrato de la ruta en `docs/api-pedidos.md` y la estructura propuesta en la sección 3 de ese documento: rutas en `api/src/rutas/`, validaciones en `api/src/validaciones/`, controladores en `api/src/controladores/` y servicios en `api/src/servicios/`. Si ya existen rutas y tests en el repo, usalos como referencia de estilo.

Ejemplo del estilo esperado, para `GET /pedidos/:id`:

```ts
// api/src/rutas/pedidos.routes.ts
router.get('/pedidos/:id', validarIdPedido, obtenerPedido);

// api/src/validaciones/pedidos.validaciones.ts
export function validarIdPedido(req: Request, res: Response, next: NextFunction) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'id inválido' });
  }
  next();
}

// api/src/controladores/pedidos.controller.ts
export async function obtenerPedido(req: Request, res: Response, next: NextFunction) {
  try {
    const pedido = await pedidosService.obtener(Number(req.params.id));
    if (!pedido) return res.status(404).json({ error: 'Pedido no encontrado' });
    res.json(pedido);
  } catch (err) {
    next(err);
  }
}
```

## Restricciones
Respetá el método, la ruta, los datos de entrada y las respuestas del contrato. Si falta una definición necesaria, señalala antes de implementar. Nombres en español, TypeScript estricto sin `any`, validación antes de llamar al servicio, SQL con parámetros (`$1`, `$2`) y errores 500 genéricos (el detalle va al log, nunca al cliente). Sin dependencias nuevas.

## Formato
Mostrá los archivos modificados, los tests de los casos acordados (éxito, 400, 404 y los demás errores del contrato) y cómo ejecutarlos.
