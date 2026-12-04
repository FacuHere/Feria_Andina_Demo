import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "./store";

/**
 * Hook tipado para despachar acciones.
 */
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();

/**
 * Hook tipado para leer el estado global.
 */
export const useAppSelector = useSelector.withTypes<RootState>();
