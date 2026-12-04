import { describe, expect, it } from "vitest";
import { calcularTotal } from "./calcularTotal";

describe("calcularTotal", () => {
  it("devuelve cero para un carrito vacío", () => {
    expect(calcularTotal([])).toBe(0);
  });

  it("calcula el total sin descuento", () => {
    const items = [{ precio: 10, cantidad: 2 }];
    expect(calcularTotal(items)).toBe(20);
  });

  it("aplica el descuento y redondea el total a dos decimales", () => {
    const items = [{ precio: 19.99, cantidad: 3, descuento: 0.2 }];
    expect(calcularTotal(items)).toBe(47.98);
  });

  it("acepta precio cero", () => {
    expect(calcularTotal([{ precio: 0, cantidad: 5 }])).toBe(0);
  });

  it("acepta cantidad cero", () => {
    expect(calcularTotal([{ precio: 10, cantidad: 0 }])).toBe(0);
  });

  it("acepta los límites del descuento", () => {
    expect(calcularTotal([{ precio: 10, cantidad: 1, descuento: 0 }])).toBe(10);
    expect(calcularTotal([{ precio: 10, cantidad: 1, descuento: 1 }])).toBe(0);
  });

  describe("errores", () => {
    it("lanza un error si alguna cantidad es negativa", () => {
      const items = [
        { precio: 10, cantidad: 2 },
        { precio: 5, cantidad: -1 },
      ];
      expect(() => calcularTotal(items)).toThrowError("Cantidad inválida");
    });

    const preciosInvalidos: Array<[string, number]> = [
      ["negativo", -1],
      ["NaN", Number.NaN],
      ["Infinity", Number.POSITIVE_INFINITY],
      ["-Infinity", Number.NEGATIVE_INFINITY],
    ];

    it.each(preciosInvalidos)(
      "lanza un error si el precio es %s",
      (_caso, precio) => {
        expect(() => calcularTotal([{ precio, cantidad: 1 }])).toThrowError(
          "Precio inválido",
        );
      },
    );

    const cantidadesInvalidas: Array<[string, number]> = [
      ["NaN", Number.NaN],
      ["Infinity", Number.POSITIVE_INFINITY],
      ["-Infinity", Number.NEGATIVE_INFINITY],
    ];

    it.each(cantidadesInvalidas)(
      "lanza un error si la cantidad es %s",
      (_caso, cantidad) => {
        expect(() => calcularTotal([{ precio: 10, cantidad }])).toThrowError(
          "Cantidad inválida",
        );
      },
    );

    const descuentosInvalidos: Array<[string, number]> = [
      ["negativo", -0.01],
      ["mayor a 1", 1.01],
      ["NaN", Number.NaN],
      ["Infinity", Number.POSITIVE_INFINITY],
      ["-Infinity", Number.NEGATIVE_INFINITY],
    ];

    it.each(descuentosInvalidos)(
      "lanza un error si el descuento es %s",
      (_caso, descuento) => {
        expect(() =>
          calcularTotal([{ precio: 10, cantidad: 1, descuento }]),
        ).toThrowError("Descuento inválido");
      },
    );
  });
});
