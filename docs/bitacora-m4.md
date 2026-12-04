# Bitácora M4 · Calidad antes del deploy 
## Tests - **Regla elegida**: Validaciones de stock y creación de pedidos en `POST /pedidos`. 
- **Casos borde de la IA**: 
- ✅ *Validado*: Intentar pedir cantidad igual a 0 o negativa (debe fallar). 
- ✅ *Validado*: Pedir exactamente el límite máximo de stock disponible (límite). 
- ✅ *Validado*: Intentar pedir más unidades que el stock actual (debe responder HTTP 409). 
- ✅ *Validado*: Enviar un `cooperativaId` inexistente o nulo (debe responder HTTP 400). 
- ❌ *Descartado*: Reintento automático de pago con pasarela externa (fuera del alcance del MVP). 
- **Qué mostró la cobertura**: 
- `api/src/pedidos/pedidos.servicio.ts`: Cobertura del 88%. Quedó sin probar la rama de excepción cuando falla la conexión con el motor de base de datos PostgreSQL. 
- `web/src/catalogo/TarjetaProducto.tsx`: Cobertura del 100%. 

--- ## Refactors 
| Smell | Archivo | Commit | 
|---|---|---| 
| Función larga con múltiples responsabilidades en validación y cálculo de totales | `api/src/pedidos/pedidos.servicio.ts` | `refactor(api): extraer calculo de totales a funcion pura` | 
| Condicionales anidados difíciles de leer para verificar el stock de items | `api/src/pedidos/pedidos.controller.ts` | `refactor(api): simplificar verificacion de stock con guard clauses` | 

--- 

## Code review (PR: [link al PR de GitHub]) 

| Comentario de la IA | Veredicto | Motivo |
|---|---|---| 
| Sugiere reemplazar `forEach` por `map` en la construcción de la respuesta. | 🟢 Correcto | Mejora la legibilidad e inmutabilidad del código. | 
| Sugiere remover el bloque `try/catch` del controlador. | 🔴 Incorrecto | Si se remueve el `try/catch`, los errores no capturados colapsan el servidor Express en lugar de responder un 500 genérico. | 
| Sugiere cambiar la firma del handler de Express para retornar `Promise<void>`. | 🟡 Discutible | Es una convención opcional en TypeScript; no altera la ejecución ni la seguridad. |

- **Mi observación propia**: La IA no detectó que el endpoint no estaba sanitizando el campo `notas` de la solicitud, permitiendo que se guarden caracteres especiales o scripts sin escapar. 

--- 

## Seguridad 
- **npm audit**: Se ejecutó `npm audit`. Se encontraron 0 vulnerabilidades de severidad alta en las dependencias de producción. Se confirmó que `.gitignore` incluye `.env` y que no hay credenciales commiteadas en el historial. 
- **Vulnerabilidad corregida**: Falta de verificación de autorización/control de acceso en un endpoint de modificación (OWASP A01:2025 - Broken Access Control). 
- **Test que lo demuestra**: Se agregó el test en `api/src/pedidos/pedidos.security.test.ts` que verifica que una petición sin token de autenticación válido devuelva HTTP 401 Unauthenticated. Antes de la corrección devolvía HTTP 200.