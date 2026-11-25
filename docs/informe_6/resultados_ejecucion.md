# Resultados reales de ejecución

## Cobertura

| Métrica | Antes | Después |
|---|---:|---:|
| Statements | 98.06 % | 97.47 % |
| Branches | 81.87 % | 81.69 % |
| Functions | 97.64 % | 96.73 % |
| Lines | 98.31 % | 98.03 % |
| Pruebas unitarias | 38 | 46 |

## Esquemas

- Suite de esquemas: 6 pruebas positivas y negativas.
- AJV detectó campos requeridos ausentes, tipos incorrectos, formatos inválidos y estructuras de error incompletas.

## Fail Fast y Soft Assertions

- Demo con `--bail=1`: 1 suite fallida y 2 satisfactorias.
- Demo sin bail: 1 suite fallida y 2 satisfactorias.
- Soft assertions: 2 pruebas unitarias satisfactorias.

## Paralelismo

| Indicador | Secuencial | Paralelo |
|---|---:|---:|
| Unitarias totales | 46 | 46 |
| Unitarias satisfactorias | 46 | 46 |
| Unitarias fallidas | 0 | 0 |
| Unitarias omitidas | 0 | 0 |
| Tiempo unitario | 1.191 s | 1.110 s |
| API totales | 45 | 45 |
| API satisfactorias | 45 | 45 |
| API fallidas | 0 | 0 |
| API omitidas | 0 | 0 |
| Tiempo API regresión | 2.335 s | 4.501 s |

Unitarias: paralelismo aproximadamente 6.8 % más rápido.

API: paralelismo aproximadamente 92.8 % más lento.

## Integración final

- Smoke: 3/3 satisfactorias.
- Regresión mock: 45/45 satisfactorias.
- Typecheck: aprobado.
- Lint: aprobado.
- Formato: aprobado.
- Cobertura: aprobó los umbrales configurados.

### Evidencia 1 — Resultados consolidados

**Descripción:** Terminal con las ejecuciones reales.

**Comando ejecutado:** `npm run validate`

**Resultado obtenido:** Validación de lint, formato, tipado y pruebas unitarias finalizada.

**Captura de pantalla:** [aqui va una imagen]
