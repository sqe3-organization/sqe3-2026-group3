# Actividad 3 - Fail Fast y Soft Assertions

## Objetivo

Configurar interrupción nativa y acumulación reutilizable de verificaciones.

## Fail Fast

Jest se controla con `--bail=1`. El proyecto ofrece:

- `npm run test:fail-fast`
- `npm run test:fail-fast:demo`
- `npm run test:fail-fast:demo:no-bail`

Jest aplica `bail` al nivel de suites; no reemplaza las aserciones tradicionales dentro de una prueba. Se deja desactivado en la suite habitual.

### Resultado demostrativo

Al ejecutar el comando con el entorno controlado falló la suite 2 y las suites 1 y 3 también se mostraron como ejecutadas en el resultado registrado. Por ello no se afirma que Jest detuvo la ejecución dentro de una suite. La ejecución sin bail obtuvo el mismo resultado de 1 suite fallida y 2 satisfactorias.

## Soft Assertions

Se creó `src/testing/SoftAssertions.ts`. La clase registra condiciones, status HTTP y propiedades, devuelve el resumen acumulado y lanza un único error al invocar `assertAll()`.

Las pruebas en `tests/unit/softAssertions.test.ts` demostraron:

- Varias verificaciones satisfactorias.
- Múltiples errores acumulados.
- Resumen con dos fallos.

## Comandos

```bash
npm run test:fail-fast
npm run test:fail-fast:demo
npm run test:fail-fast:demo:no-bail
npm run test:unit
```

### Evidencia 1 — Configuración Fail Fast

**Descripción:** Scripts con `--bail=1` y control configurable.

**Comando ejecutado:** `npm run test:fail-fast:demo`

**Resultado esperado/obtenido:** Demo controlado con una suite fallida.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 2 — Ejecución demostrativa

**Descripción:** Suite aislada que genera un fallo controlado.

**Comando ejecutado:** `npm run test:fail-fast:demo`

**Resultado esperado/obtenido:** 1 suite fallida, 2 satisfactorias y fallo demostrativo visible.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 3 — Soft Assertions

**Descripción:** Implementación reutilizable de `SoftAssertions`.

**Comando ejecutado:** `npm run test:unit`

**Resultado esperado/obtenido:** Los casos de soft assertions pasaron.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 4 — Múltiples verificaciones

**Descripción:** Verificaciones de status y propiedades sin fallos inmediatos.

**Comando ejecutado:** `npm run test:unit`

**Resultado esperado/obtenido:** Sin entradas en el resumen de fallos.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 5 — Errores acumulados

**Descripción:** Fallos de status y propiedad presentados en un único error.

**Comando ejecutado:** `npm run test:unit`

**Resultado esperado/obtenido:** Resumen con 2 fallos.

**Captura de pantalla:** [aqui va una imagen]
