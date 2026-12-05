import { describe, expect, it } from "vitest";
import type { Producto } from "../catalogo/catalogoSlice";
import {
  agregarProducto,
  cambiarCantidad,
  carritoReducer,
  quitarProducto,
  seleccionarTotalCarrito,
  vaciarCarrito,
} from "./carritoSlice";

const poncho: Producto = {
  id: 1,
  nombre: "Poncho de llama",
  precio: 100,
  stock: 2,
  categoria: "Textiles",
};

const manta: Producto = {
  id: 2,
  nombre: "Manta andina",
  precio: 250,
  stock: 5,
  categoria: "Textiles",
};

describe("carritoSlice", () => {
  it("arranca vacío y con total cero", () => {
    const estado = carritoReducer(undefined, { type: "@@INIT" });

    expect(estado.items).toEqual([]);
    expect(seleccionarTotalCarrito({ carrito: estado })).toBe(0);
  });

  it("agrega un producto con cantidad uno", () => {
    const estado = carritoReducer(undefined, agregarProducto(poncho));

    expect(estado.items).toEqual([
      {
        productoId: 1,
        nombre: "Poncho de llama",
        precio: 100,
        cantidad: 1,
        stock: 2,
      },
    ]);
  });

  it("incrementa la cantidad sin superar el stock", () => {
    let estado = carritoReducer(undefined, agregarProducto(poncho));
    estado = carritoReducer(estado, agregarProducto(poncho));
    estado = carritoReducer(estado, agregarProducto(poncho));

    expect(estado.items[0]?.cantidad).toBe(2);
  });

  it("ignora productos sin stock", () => {
    const estado = carritoReducer(
      undefined,
      agregarProducto({ ...poncho, stock: 0 }),
    );

    expect(estado.items).toEqual([]);
  });

  it("agrega productos distintos como ítems separados", () => {
    let estado = carritoReducer(undefined, agregarProducto(poncho));
    estado = carritoReducer(estado, agregarProducto(manta));

    expect(estado.items).toHaveLength(2);
    expect(seleccionarTotalCarrito({ carrito: estado })).toBe(350);
  });

  it("acota la cantidad entre uno y el stock", () => {
    let estado = carritoReducer(undefined, agregarProducto(poncho));

    estado = carritoReducer(
      estado,
      cambiarCantidad({ productoId: 1, cantidad: 0 }),
    );
    expect(estado.items[0]?.cantidad).toBe(1);

    estado = carritoReducer(
      estado,
      cambiarCantidad({ productoId: 1, cantidad: 99 }),
    );
    expect(estado.items[0]?.cantidad).toBe(2);
  });

  it("ignora el cambio de cantidad de un producto que no está en el carrito", () => {
    const estado = carritoReducer(
      undefined,
      cambiarCantidad({ productoId: 99, cantidad: 3 }),
    );

    expect(estado.items).toEqual([]);
  });

  it("quita un producto y vacía el carrito", () => {
    let estado = carritoReducer(undefined, agregarProducto(poncho));
    estado = carritoReducer(estado, agregarProducto(manta));

    estado = carritoReducer(estado, quitarProducto(1));
    expect(estado.items.map((item) => item.productoId)).toEqual([2]);

    estado = carritoReducer(estado, vaciarCarrito());
    expect(estado.items).toEqual([]);
  });
});
