# Bitácora M3 · Catálogo de Feria Andina 
## Herramienta usada 
- **Herramienta / Modelo**: OpenCode con DeepSeek 4.1 Flash. 
--- 
## Decisiones sobre el código de la IA 
### 1. Consultas SQL parametrizadas en `productos.servicio.ts` 
- **Decisión**: 🟢 Aceptar 
- **Por qué**: La IA utilizó parámetros de consulta (`$1`, `$2`) en lugar de concatenar directamente las variables en la consulta SQL. Esto cumple con la regla de seguridad del Módulo 3 y previene vulnerabilidades de inyección SQL (OWASP A05). 
- **Qué cambié**: Ningún cambio necesario en la estructura SQL; se aceptó la propuesta tal como fue generada. ### 
2. Formato de precio y conversión de paginación en Express 
- **Decisión**: 🟡 Ajustar 
- **Por qué**: 1. En el backend, los parámetros que vienen de `req.query` (como `pagina` y `cooperativaId`) llegan como cadenas de texto (`string`). Si se pasan directo a la consulta o al cálculo del `OFFSET`, se pueden producir errores de tipos. 2. En el frontend (`TarjetaProducto.tsx`), la IA usó una concatenación simple de texto (`$ ${precio}`) en lugar de formatear la moneda adecuadamente para Argentina. 
- **Qué cambié**: - En el backend se agregó el parseo explícito a número entero (`parseInt(pagina as string, 10)`) con validación de valor mínimo igual a 1. - En el frontend se implementó `Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })` para garantizar una presentación profesional de los precios. ### 
3. Manejo de estado de error en Redux Toolkit 
- **Decisión**: 🔴 Descartar 
- **Por qué**: En una de las iteraciones, la IA sugirió omitir el caso `rejected` en los `extraReducers` del slice `catalogo` y manejar el mensaje de error con un `useState` local dentro del componente `Catalogo.tsx`. Esto violaba el criterio de la rúbrica que exige que Redux maneje de forma centralizada la carga, el éxito y el error. 
- **Qué cambié**: Se descartó el estado local del componente y se reescribió el slice `catalogoSlice.ts` utilizando los tres casos de `extraReducers` (`pending`, `fulfilled`, `rejected`), consumiendo el mensaje de error directamente mediante los hooks tipados de Redux. 

--- 

## Prueba de los tests 

- **Qué rompí a propósito**: En el componente `TarjetaProducto.tsx`, comenté temporalmente la condición de verificación de stock (`if (stock === 0)`), haciendo que el componente renderizara siempre el precio y no mostrara el mensaje «Sin stock», incluso cuando el stock era 0. 
- **Qué test falló**: Al ejecutar `npm test`, falló la suite de `TarjetaProducto.test.tsx` ejecutada con Vitest y React Testing Library. El test arrojó el siguiente error: 
> `TestingLibraryElementError: Unable to find an element with the text: /Sin stock/i` 
> `Error: expected element NOT to be in the document, but found price element.` Esto confirmó que los tests están bien estructurados y detectan eficazmente las regresiones o fallos en las reglas de negocio. 

--- 

## Lo que sumaría al AGENTS.md 
1. **Backend**: Todo endpoint paginado que reciba parámetros por `req.query` debe parsear y validar explícitamente los tipos a `Number` antes de pasarlos a la consulta SQL parametrizada. 
2. **Frontend**: El formateo de montos en pesos debe realizarse siempre a través de `Intl.NumberFormat('es-AR')` y los componentes visuales no deben manejar estados asíncronos en `useState` si dichos datos corresponden a un slice de Redux. 
3. **Seguridad**: Prohibir explícitamente la captura implícita o exposición de mensajes de error internos de la base de datos PostgreSQL en las respuestas HTTP al cliente.