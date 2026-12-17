# Actividad 1 - Medición y mejora de cobertura

## Objetivo

Medir cobertura de código y separar esa métrica de la cobertura funcional de endpoints.

## Estado inicial y análisis

Jest ya tenía cobertura con `collectCoverageFrom` y umbrales globales. Antes de los cambios se obtuvo Statements 98.06 %, Branches 81.87 %, Functions 97.64 % y Lines 98.31 %, con 38 pruebas unitarias.

## Implementación

Se mantuvo Jest/Istanbul y se añadió cobertura de `src/schemas/**/*.ts` y `src/testing/**/*.ts`. El umbral global exige 80 % en statements, functions y lines; las carpetas críticas conservan 80 % en branches.

Archivos modificados: `jest.config.js`, `package.json`, `src/schemas/validate.ts`, `src/testing/SoftAssertions.ts` y pruebas unitarias relacionadas.

## Ejecución real

| Métrica | Antes | Después |
|---|---:|---:|
| Statements | 98.06 % | 97.47 % |
| Branches | 81.87 % | 81.69 % |
| Functions | 97.64 % | 96.73 % |
| Lines | 98.31 % | 98.03 % |
| Pruebas unitarias | 38 | 46 |

La comparación no corresponde a exactamente el mismo conjunto de archivos porque la medición final incorporó esquemas y utilidades nuevas. No se reporta una mejora artificial. Los módulos nuevos elevaron la cobertura visible del framework, pero el agregado al conjunto medido redujo ligeramente algunos totales globales.

Cobertura funcional: el proyecto expone un endpoint GraphQL HTTP sobre `/` con método POST. Las pruebas cubren autorización, lectura, creación, actualización, archivo y eliminación. Para REST no existe una métrica disponible porque el proyecto no implementa rutas REST.

## Comandos

```bash
npm run test:unit:coverage
npm run test:integration
npx jest --selectProjects api --maxWorkers=50% --testPathIgnorePatterns=tests/boards/auth.test.ts
```

## Evidencias

### Evidencia 1 — Configuración de cobertura

**Descripción:** Archivo Jest donde se seleccionan módulos y umbrales.

**Comando ejecutado:** `npm run test:unit:coverage`

**Resultado esperado/obtenido:** Reporte HTML, LCOV y tabla textual con las métricas reales.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 2 — Ejecución inicial

**Descripción:** Ejecución previa de 38 pruebas unitarias.

**Comando ejecutado:** `npm run test:unit:coverage`

**Resultado esperado/obtenido:** 6 suites y 38 pruebas satisfactorias antes de incorporar las nuevas pruebas.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 3 — Reporte inicial

**Descripción:** Tabla de cobertura inicial.

**Comando ejecutado:** `npm run test:unit:coverage`

**Resultado esperado/obtenido:** 98.06 % statements, 81.87 % branches, 97.64 % functions y 98.31 % lines.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 4 — Pruebas E2E

**Descripción:** Flujo mock create-read-update/archive-delete.

**Comando ejecutado:** `npm run test:integration`

**Resultado esperado/obtenido:** Smoke 3/3 y regresión 45/45 satisfactorias con el mock local.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 5 — Cobertura final

**Descripción:** Cobertura de la suite final de 46 pruebas.

**Comando ejecutado:** `npm run test:unit:coverage`

**Resultado esperado/obtenido:** 97.47 % statements, 81.69 % branches, 96.73 % functions y 98.03 % lines.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 6 — Comparación

**Descripción:** Tabla comparativa antes y después.

**Comando ejecutado:** Ninguno adicional; los datos proceden de las ejecuciones anteriores.

**Resultado esperado/obtenido:** Se documenta el cambio real sin ocultar que la medición final incluye módulos nuevos.

**Captura de pantalla:** [aqui va una imagen]
