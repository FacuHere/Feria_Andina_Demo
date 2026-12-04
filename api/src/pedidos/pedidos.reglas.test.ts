import { describe, expect, it } from "vitest";
import {
  ErrorPedidoInvalido,
  ErrorRecursoNoEncontrado,
  ErrorStockInsuficiente,
  agruparCantidadesPorProducto,
  calcularStockRestante,
  validarCuerpoPedido,
  validarProductosDelPedido,
} from "./pedidos.reglas";

/**
 * Tests unitarios de las reglas de negocio de pedidos.
 *
 * Cubren los casos borde de validación, límites de stock, productos
 * repetidos, productos de otra cooperativa y una simulación de dos pedidos
 * que compiten por la última unidad.
 */
describe("reglas de negocio de pedidos", () => {
  describe("validarCuerpoPedido", () => {
    it("rechaza un pedido sin ítems", () => {
      expect(() =>
        validarCuerpoPedido({ cooperativaId: 3, items: [] }),
      ).toThrow(ErrorPedidoInvalido);
    });

    it("rechaza cantidades nulas, negativas, cero o no enteras", () => {
      const cantidadesInvalidas: unknown[] = [null, -1, 0, 1.5, "2"];

      for (const cantidad of cantidadesInvalidas) {
        expect(() =>
          validarCuerpoPedido({
            cooperativaId: 3,
            items: [{ productoId: 1, cantidad }],
          }),
        ).toThrow(ErrorPedidoInvalido);
      }
    });

    it("rechaza una cooperativa faltante o inválida", () => {
      expect(() =>
        validarCuerpoPedido({ items: [{ productoId: 1, cantidad: 1 }] }),
      ).toThrow(ErrorPedidoInvalido);

      expect(() =>
        validarCuerpoPedido({
          cooperativaId: null,
          items: [{ productoId: 1, cantidad: 1 }],
        }),
      ).toThrow(ErrorPedidoInvalido);
    });
  });

  describe("agruparCantidadesPorProducto", () => {
    it("suma las cantidades cuando el mismo producto aparece varias veces", () => {
      const cantidades = agruparCantidadesPorProducto([
        { productoId: 1, cantidad: 2 },
        { productoId: 1, cantidad: 3 },
        { productoId: 2, cantidad: 1 },
      ]);

      expect(cantidades.get(1)).toBe(5);
      expect(cantidades.get(2)).toBe(1);
    });
  });

  describe("calcularStockRestante", () => {
    it("acepta el límite exacto y deja el stock en cero", () => {
      const restante = calcularStockRestante(new Map([[1, 5]]), [
        { productoId: 1, cantidad: 5 },
      ]);

      expect(restante.get(1)).toBe(0);
    });

    it("rechaza una unidad por encima del stock disponible", () => {
      expect(() =>
        calcularStockRestante(new Map([[1, 5]]), [
          { productoId: 1, cantidad: 6 },
        ]),
      ).toThrow(ErrorStockInsuficiente);
    });

    it("valida el total cuando el producto se repite en varios ítems", () => {
      expect(() =>
        calcularStockRestante(new Map([[1, 4]]), [
          { productoId: 1, cantidad: 2 },
          { productoId: 1, cantidad: 3 },
        ]),
      ).toThrow(ErrorStockInsuficiente);
    });

    it("simula dos pedidos por la última unidad: el segundo queda sin stock", () => {
      const stockInicial = new Map([[1, 1]]);

      const stockTrasPrimero = calcularStockRestante(stockInicial, [
        { productoId: 1, cantidad: 1 },
      ]);

      expect(stockTrasPrimero.get(1)).toBe(0);

      expect(() =>
        calcularStockRestante(stockTrasPrimero, [
          { productoId: 1, cantidad: 1 },
        ]),
      ).toThrow(ErrorStockInsuficiente);
    });
  });

  describe("validarProductosDelPedido", () => {
    it("rechaza un producto que pertenece a otra cooperativa", () => {
      expect(() =>
        validarProductosDelPedido(
          [{ productoId: 1, cantidad: 1 }],
          [{ id: 1, cooperativaId: 99, stock: 5 }],
          3,
        ),
      ).toThrow(ErrorPedidoInvalido);
    });

    it("rechaza un producto inexistente", () => {
      expect(() =>
        validarProductosDelPedido(
          [{ productoId: 1, cantidad: 1 }],
          [],
          3,
        ),
      ).toThrow(ErrorRecursoNoEncontrado);
    });
  });
});
