import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ItemCarrito, Producto } from "../types";
import { calcularTotal } from "./calcularTotal";
export type { ItemCarrito } from "../types";

export type EstadoEnvio = "idle" | "enviando" | "exito" | "error";

export interface CarritoState {
  items: ItemCarrito[];
  estadoEnvio: EstadoEnvio;
  mensajeError: string | null;
  pedidoIdRealizado: number | null;
}

const estadoInicial: CarritoState = {
  items: [],
  estadoEnvio: "idle",
  mensajeError: null,
  pedidoIdRealizado: null,
};

interface RespuestaPedido {
  id: number;
}

interface ErrorPedido {
  error?: string;
}

export const confirmarPedido = createAsyncThunk<
  RespuestaPedido,
  number,
  { state: { carrito: CarritoState }; rejectValue: string }
>("carrito/confirmarPedido", async (cooperativaId, { getState, rejectWithValue }) => {
  const items = getState().carrito.items;

  try {
    const respuesta = await fetch("/pedidos", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-cooperativa-id": String(cooperativaId),
      },
      body: JSON.stringify({
        cooperativaId,
        items: items.map(({ productoId, cantidad }) => ({ productoId, cantidad })),
      }),
    });

    const cuerpo = (await respuesta.json().catch(() => null)) as ErrorPedido | RespuestaPedido | null;

    if (respuesta.status === 409) {
      return rejectWithValue("Sin stock suficiente para uno de los productos");
    }
    if (!respuesta.ok) {
      return rejectWithValue(
        (cuerpo as ErrorPedido | null)?.error ?? "No se pudo confirmar el pedido",
      );
    }

    const pedido = cuerpo as RespuestaPedido | null;
    if (!pedido || typeof pedido.id !== "number") {
      return rejectWithValue("La respuesta del pedido no contiene un identificador válido");
    }
    return pedido;
  } catch {
    return rejectWithValue("No se pudo conectar con la API");
  }
});

const carritoSlice = createSlice({
  name: "carrito",
  initialState: estadoInicial,
  reducers: {
    agregarAlCarrito(state, action: PayloadAction<Producto>) {
      const producto = action.payload;
      if (producto.stock <= 0) return;

      const existente = state.items.find((item) => item.productoId === producto.id);
      if (existente) {
        if (existente.cantidad < existente.stock) existente.cantidad += 1;
        return;
      }

      state.items.push({
        productoId: producto.id,
        nombre: producto.nombre,
        precio: producto.precio,
        cantidad: 1,
        stock: producto.stock,
      });
    },
    quitarDelCarrito(state, action: PayloadAction<number>) {
      state.items = state.items.filter((item) => item.productoId !== action.payload);
    },
    cambiarCantidad(state, action: PayloadAction<{ productoId: number; cantidad: number }>) {
      const item = state.items.find((producto) => producto.productoId === action.payload.productoId);
      if (item) item.cantidad = Math.min(Math.max(1, action.payload.cantidad), item.stock);
    },
    limpiarCarrito(state) {
      state.items = [];
    },
    resetearEstadoEnvio(state) {
      state.estadoEnvio = "idle";
      state.mensajeError = null;
      state.pedidoIdRealizado = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(confirmarPedido.pending, (state) => {
        state.estadoEnvio = "enviando";
        state.mensajeError = null;
        state.pedidoIdRealizado = null;
      })
      .addCase(confirmarPedido.fulfilled, (state, action) => {
        state.items = [];
        state.estadoEnvio = "exito";
        state.pedidoIdRealizado = action.payload.id;
      })
      .addCase(confirmarPedido.rejected, (state, action) => {
        state.estadoEnvio = "error";
        state.mensajeError = action.payload ?? "No se pudo confirmar el pedido";
      });
  },
});

export const {
  agregarAlCarrito,
  quitarDelCarrito,
  limpiarCarrito,
  resetearEstadoEnvio,
  cambiarCantidad,
} = carritoSlice.actions;

// Alias conservados para los componentes y pruebas ya existentes.
export const agregarProducto = agregarAlCarrito;
export const quitarProducto = quitarDelCarrito;
export const vaciarCarrito = limpiarCarrito;

export const carritoReducer = carritoSlice.reducer;

interface EstadoConCarrito {
  carrito: CarritoState;
}

export const seleccionarTotalCarrito = (state: EstadoConCarrito): number =>
  calcularTotal(state.carrito.items);
