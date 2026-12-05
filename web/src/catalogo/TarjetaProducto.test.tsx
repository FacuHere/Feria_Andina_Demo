import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Producto } from "./catalogoSlice";
import { TarjetaProducto } from "./TarjetaProducto";

afterEach(cleanup);

const producto: Producto = {
  id: 1,
  nombre: "Poncho de llama",
  precio: 1500,
  stock: 4,
  categoria: "Textiles",
};

describe("TarjetaProducto", () => {
  it("muestra el nombre, el precio en pesos y el stock", () => {
    render(<TarjetaProducto producto={producto} />);

    expect(
      screen.getByRole("heading", { name: "Poncho de llama" }),
    ).toBeTruthy();
    expect(screen.getByText(/\$\s*1\.500/)).toBeTruthy();
    expect(screen.getByText("Stock: 4")).toBeTruthy();
  });

  it("muestra 'Sin stock' y no renderiza el precio cuando stock es 0", () => {
    render(<TarjetaProducto producto={{ ...producto, stock: 0 }} />);

    expect(screen.getByText("Sin stock")).toBeTruthy();
    expect(screen.queryByText(/\$/)).toBeNull();
    expect(screen.getByText("Stock: 0")).toBeTruthy();
  });

  it("invoca onAgregar al hacer clic en 'Agregar al carrito'", () => {
    const onAgregar = vi.fn();

    render(<TarjetaProducto producto={producto} onAgregar={onAgregar} />);
    fireEvent.click(screen.getByRole("button", { name: "+ Agregar al carrito" }));

    expect(onAgregar).toHaveBeenCalledOnce();
  });

  it("deshabilita 'Agregar' cuando no hay stock", () => {
    const onAgregar = vi.fn();

    render(
      <TarjetaProducto
        producto={{ ...producto, stock: 0 }}
        onAgregar={onAgregar}
      />,
    );

    const boton = screen.getByRole("button", {
      name: "+ Agregar al carrito",
    }) as HTMLButtonElement;

    expect(boton.disabled).toBe(true);
    fireEvent.click(boton);
    expect(onAgregar).not.toHaveBeenCalled();
  });
});
