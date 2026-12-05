import { Carrito } from "./carrito/Carrito";
import { Catalogo } from "./catalogo/Catalogo";
import estilos from "./App.module.css";

const COOPERATIVA_DEMO = 1;

/**
 * Aplicación web de Feria Andina.
 * Muestra el catálogo de la cooperativa de demostración.
 */
export function App() {
  return (
    <div className={estilos.app}>
      <header className={estilos.encabezado}>
        <h1 className={estilos.titulo}>Feria Andina</h1>
        <p className={estilos.subtitulo}>Cooperativa Textil Andina</p>
      </header>

      <main className={estilos.contenido}>
        <Catalogo cooperativaId={COOPERATIVA_DEMO} />
        <Carrito cooperativaId={COOPERATIVA_DEMO} />
      </main>
    </div>
  );
}
