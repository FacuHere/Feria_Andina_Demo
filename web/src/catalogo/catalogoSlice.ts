import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

/**
 * Producto del catálogo de una cooperativa.
 */
export interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  categoria: string;
}

interface CatalogoState {
  productos: Producto[];
  cargando: boolean;
  error: string | null;
}

const estadoInicial: CatalogoState = {
  productos: [],
  cargando: false,
  error: null,
};

/**
 * Obtiene los productos de una cooperativa desde `GET /productos`.
 *
 * @param cooperativaId Identificador de la cooperativa.
 * @returns Lista de productos o un mensaje de error legible.
 */
export const obtenerProductos = createAsyncThunk<
  Producto[],
  number,
  { rejectValue: string }
>("catalogo/obtenerProductos", async (cooperativaId, { rejectWithValue }) => {
  try {
    const respuesta = await fetch(
      `/productos?cooperativaId=${cooperativaId}`,
    );

    if (!respuesta.ok) {
      const cuerpo = (await respuesta.json().catch(() => null)) as {
        error?: string;
      } | null;

      return rejectWithValue(
        cuerpo?.error ?? "No se pudieron obtener los productos",
      );
    }

    return (await respuesta.json()) as Producto[];
  } catch {
    return rejectWithValue("No se pudieron obtener los productos");
  }
});

const catalogoSlice = createSlice({
  name: "catalogo",
  initialState: estadoInicial,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(obtenerProductos.pending, (state) => {
        state.cargando = true;
        state.error = null;
      })
      .addCase(obtenerProductos.fulfilled, (state, action) => {
        state.cargando = false;
        state.productos = action.payload;
      })
      .addCase(obtenerProductos.rejected, (state, action) => {
        state.cargando = false;
        state.error =
          action.payload ?? "No se pudieron obtener los productos";
      });
  },
});

export const catalogoReducer = catalogoSlice.reducer;
