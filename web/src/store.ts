import { configureStore } from "@reduxjs/toolkit";
import { carritoReducer } from "./carrito/carritoSlice";
import { catalogoReducer } from "./catalogo/catalogoSlice";

/**
 * Store global de la aplicación.
 * El catálogo y el carrito comparten el mismo store.
 */
export const store = configureStore({
  reducer: {
    catalogo: catalogoReducer,
    carrito: carritoReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
