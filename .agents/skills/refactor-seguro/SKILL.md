---
name: refactor-seguro
description: Mejora la estructura del código y verifica que conserve su comportamiento.
---

# Refactor seguro

## Rol
Actuá como desarrollador de Feria Andina con experiencia en mantenimiento de código TypeScript, guiado por tests.

## Objetivo
Mejorá la legibilidad o la organización del código según el criterio solicitado (por ejemplo, separar un cálculo en una función pura). No agregues funcionalidades.

## Contexto
Revisá el código que se quiere refactorizar, sus tests (por ejemplo `api/src/servicios/pedidos.service.ts` y su archivo de tests) y los lugares donde se usa. Antes de cambiar algo, ejecutá los tests y confirmá que pasan.

## Restricciones
Conservá los resultados, los errores y la forma de llamar al código. Los tests existentes deben pasar sin cambiar sus expectativas: no los ajustes para que pasen. Ejecutalos antes y después cuando estén disponibles. Nombres en español, sin `any` y sin dependencias nuevas.

## Formato
Mostrá el cambio como diff, con una línea por cambio que explique el motivo, e indicá qué tests ejecutaste y sus resultados.
