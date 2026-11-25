# Actividad 4 - Ejecución paralela

## Objetivo

Configurar ejecución paralela nativa y comparar tiempos reales.

## Viabilidad

Jest soporta ejecución por archivos con `--maxWorkers=50%`. Las pruebas unitarias son independientes. La API mock mantiene estado compartido en memoria, pero los nombres e identificadores de los casos permiten ejecución aislada. La suite E2E conserva dependencia interna entre sus cinco pasos y no debe repartirse internamente.

## Configuración

Se añadieron `test:sequential`, `test:parallel` y el proyecto `demo` en `jest.config.js`. CI ejecuta las pruebas unitarias con hasta el 50 % de los CPU.

## Comparación real

| Indicador | Secuencial | Paralelo |
|---|---:|---:|
| Pruebas unitarias | 46 | 46 |
| Satisfactorias | 46 | 46 |
| Fallidas | 0 | 0 |
| Omitidas | 0 | 0 |
| Tiempo unitario | 1.191 s | 1.110 s |

El paralelismo unitario fue aproximadamente 6.8 % más rápido.

| Indicador API mock | Secuencial | Paralelo |
|---|---:|---:|
| Pruebas totales | 45 | 45 |
| Satisfactorias | 45 | 45 |
| Fallidas | 0 | 0 |
| Omitidas | 0 | 0 |
| Tiempo de regresión | 2.335 s | 4.501 s |

La ejecución paralela de API fue aproximadamente 92.8 % más lenta en esta máquina. No se considera una mejora ni se recomienda aumentar workers para este conjunto hasta analizar la sobrecarga y el mock.

## Comandos

```bash
npx jest --selectProjects unit --runInBand
npx jest --selectProjects unit --maxWorkers=50%
npm run test:integration
TEST_ENV=mock API_TOKEN=mock-token BASE_URL=http://localhost:4000 DELAY_MS=0 npx jest --selectProjects api --maxWorkers=50% --testPathIgnorePatterns=tests/boards/auth.test.ts
```

### Evidencia 1 — Configuración

**Descripción:** Scripts secuencial y paralelo.

**Comando ejecutado:** `npm run test:parallel`

**Resultado esperado/obtenido:** Jest utilizó workers con 50 % de CPU.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 2 — Ejecución secuencial

**Descripción:** 46 pruebas unitarias con `--runInBand`.

**Comando ejecutado:** `npx jest --selectProjects unit --runInBand`

**Resultado esperado/obtenido:** 8 suites, 46 pruebas, 1.191 s.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 3 — Ejecución paralela

**Descripción:** 46 pruebas unitarias con 50 % de workers.

**Comando ejecutado:** `npx jest --selectProjects unit --maxWorkers=50%`

**Resultado esperado/obtenido:** 8 suites, 46 pruebas, 1.110 s.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 4 — Comparación

**Descripción:** Tabla comparativa de unitarias y API.

**Comando ejecutado:** Comparación de las ejecuciones anteriores.

**Resultado esperado/obtenido:** Unitarias 6.8 % más rápidas; API 92.8 % más lenta.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 5 — Dificultades

**Descripción:** Sobreprocesamiento de archivos cortos y falta de beneficio en un mock rápido.

**Comando ejecutado:** Ejecución paralela API indicada arriba.

**Resultado esperado/obtenido:** Sin conflictos ni fallos, pero con mayor tiempo total.

**Captura de pantalla:** [aqui va una imagen]
