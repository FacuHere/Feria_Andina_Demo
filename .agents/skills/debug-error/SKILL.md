---
name: debug-error
description: Analiza un error a partir de su traza y verifica la corrección con un test.
---

# Depurar un error

## Rol
Actuá como desarrollador de Feria Andina con experiencia en depuración de Node y TypeScript.

## Objetivo
Proponé las causas posibles, de la más a la menos probable, e identificá la causa del error con una corrección verificable.

## Contexto
Revisá el mensaje de error, el stack trace completo, el código involucrado (por archivo, por ejemplo `api/src/servicios/pedidos.service.ts`) y los pasos para reproducirlo. Compará el resultado esperado con el resultado real. Si falta alguno de estos datos, pedilo antes de responder.

## Restricciones
Creá o identificá un test que reproduzca el fallo. Comprobá que falle antes de aplicar la corrección y que pase después. Limitá los cambios a la causa del error: sin cambiar firmas de funciones, sin agregar dependencias, sin usar `any` y sin esconder el error con un `try/catch`.

## Formato
Indicá las causas en una lista ordenada y, en bloques separados, el test y la corrección, con el resultado antes y después. Si no pudiste ejecutarlo, indicá cómo correrlo.
