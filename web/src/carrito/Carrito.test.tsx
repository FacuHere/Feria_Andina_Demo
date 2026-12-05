import { configureStore } from "@reduxjs/toolkit";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Producto } from "../catalogo/catalogoSlice";
import { catalogoReducer } from "../catalogo/catalogoSlice";
import { Carrito } from "./Carrito";
import { agregarProducto, carritoReducer } from "./carritoSlice";

const poncho: Producto = {
  id: 1,
  nombre: "Poncho de llama",
  precio: 100,
  stock: 2,
  categoria: "Textiles",
};

/**
 * Respuesta mínima que consumen `Carrito` y `obtenerProductos`.
 */
function respuesta(cuerpo: unknown, ok = true, status = 200) {
  return {
    ok,
    status,
    json: async () => cuerpo,
  };
}

const fetchMock = vi.fn(
  async (_url: string, _opciones?: RequestInit) => respuesta([]),
);

function crearStore() {
  return configureStore({
    reducer: {
      catalogo: catalogoReducer,
      carrito: carritoReducer,
    },
  });
}

function renderizar(store: ReturnType<typeof crearStore>) {
  render(
    <Provider store={store}>
      <Carrito />
    </Provider>,
  );
}

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => respuesta([]));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Carrito", () => {
  it("muestra un mensaje cuando está vacío", () => {
    renderizar(crearStore());

    expect(screen.getByText("Agregá productos del catálogo.")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Confirmar pedido" }),
    ).toBeNull();
  });

  it("confirma el pedido contra POST /pedidos y vacía el carrito", async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (url === "/pedidos") {
        return respuesta({ id: 7 }, true, 201);
      }

      return respuesta([]);
    });

    const store = crearStore();
    renderizar(store);

    act(() => {
      store.dispatch(agregarProducto(poncho));
    });

    expect(screen.getByText("Poncho de llama")).toBeTruthy();
    expect(screen.getAllByText(/\$\s*100/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "Confirmar pedido" }));

    expect(
      await screen.findByText("¡Pedido #7 creado con éxito!"),
    ).toBeTruthy();
    expect(store.getState().carrito.items).toHaveLength(0);

    const [url, opciones] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/pedidos");
    expect(opciones).toMatchObject({
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-cooperativa-id": "1",
      },
    });

    const cuerpo = JSON.parse(String(opciones?.body)) as {
      cooperativaId: number;
      items: Array<{ productoId: number; cantidad: number }>;
    };

    expect(cuerpo).toEqual({
      cooperativaId: 1,
      items: [{ productoId: 1, cantidad: 1 }],
    });
  });

  it("muestra el error de la API y conserva el carrito", async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (url === "/pedidos") {
        return respuesta({ error: "No hay stock suficiente" }, false, 409);
      }

      return respuesta([]);
    });

    const store = crearStore();
    renderizar(store);

    act(() => {
      store.dispatch(agregarProducto(poncho));
    });

    fireEvent.click(screen.getByRole("button", { name: "Confirmar pedido" }));

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toBe(
      "Error: Sin stock suficiente para uno de los productos",
    );
    expect(store.getState().carrito.items).toHaveLength(1);
  });
});
