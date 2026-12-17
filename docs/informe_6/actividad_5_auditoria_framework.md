# Actividad 5 - Auditoría completa del framework

## Objetivo

Realizar una revisión técnica integral y registrar la matriz inicial-final.

## Resultados

| Área | Estado inicial | Mejoras realizadas | Estado final |
|---|---|---|---|
| Arquitectura | Jest/TypeScript por capas | Separación de utilidades soft assertions y esquemas | Mantiene separación y añade reutilización |
| Cobertura | Jest/Istanbul existente | Nuevos módulos medidos y reportes scripts | 97.47 % statements, 81.69 % branches |
| E2E | Flujo mock existente | Integración local reproducible corregida | 45/45 en la regresión mock |
| Esquemas | AJV solo para boards | Validador GraphQL de errores reutilizable y pruebas negativas | Contratos positivos y negativos verificables |
| Fail Fast | Sin script específico | Scripts nativos `--bail=1` y demos aisladas | Configurado pero limitado al modelo de Jest |
| Soft Assertions | No existía | Clase reutilizable y pruebas unitarias | Implementado |
| Paralelismo | Pruebas secuenciales | Scripts y proyecto demo | Medido; API no mostró mejora |
| Debugging | Winston y logs JSON | Uso de códigos, logs y reportes existentes | Mantiene trazabilidad sin secretos |
| Reportes | JUnit, HTML y logs | Conservados y generados por CI | Apto para artefactos |
| CI/CD | Push, PR y schedule existentes | Workers unitarios integrados | Pipeline ampliado sin eliminar etapas |

## Calidad y arquitectura

La capa de servicios no construye HTTP en las pruebas. RequestManager mantiene el patrón Singleton y TestContext aisla datos por suite. Las dependencias están gestionadas por npm y package-lock.

## CI/CD

GitHub Actions ejecuta lint, formato, tipado, cobertura, validación de datasets y pruebas mock. La API real solo se ejecuta en schedule o workflow_dispatch y usa secretos.

## Ejecución continua

Push y pull request ejecutan calidad e integración mock. Schedule y dispatch permiten API real. Los artefactos conservan reportes y cobertura.

## Conclusión

Fortalezas: arquitectura por capas, mock local, AJV, reportes y CI.

Debilidades: suite API lenta localmente, sin OpenAPI 3.x, demo Fail Fast limitada al comportamiento de suites y sin medición histórica persistente.

Problemas identificados: el script local de integración no fijaba el ambiente mock y pudo ejecutar contra QA. Se corrigió con variables explícitas en los scripts.

Mejoras realizadas: validadores ampliados, soft assertions, scripts paralelos, fail fast y cobertura ampliada.

Mejoras pendientes: valorar un contrato OpenAPI o JSON versionado y optimizar el overhead paralelo en API.

### Evidencia 1 — Estructura final

**Descripción:** Árbol con `src`, `tests`, `mock`, `reports`, `coverage` y `docs/informe_6`.

**Comando ejecutado:** `find src tests mock docs/informe_6 -maxdepth 2 -type f | sort`

**Resultado esperado/obtenido:** Carpetas finales visibles.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 2 — Reportes

**Descripción:** JUnit XML, HTML y reporte de logs.

**Comando ejecutado:** `npm run test:unit:coverage`

**Resultado esperado/obtenido:** Archivos en `coverage/` y `reports/`.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 3 — Logs y debugging

**Descripción:** Logs de inicio, petición y error sin credenciales.

**Comando ejecutado:** `npm run test:integration`

**Resultado esperado/obtenido:** Estado HTTP, operación y duración disponibles en los logs.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 4 — Pipeline

**Descripción:** Workflow de GitHub Actions.

**Comando ejecutado:** `git diff -- .github/workflows/api-tests.yml`

**Resultado esperado/obtenido:** Etapas de calidad y mock, junto con ejecución real programada.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 5 — Ejecución automatizada

**Descripción:** Disparadores push, pull_request, schedule y workflow_dispatch.

**Comando ejecutado:** `sed -n '1,120p' .github/workflows/api-tests.yml`

**Resultado esperado/obtenido:** Automatización visible en el workflow.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 6 — Resultados generales

**Descripción:** Resultados consolidados de unitarias e integración.

**Comando ejecutado:** `npm run validate`

**Resultado esperado/obtenido:** Validación final del repositorio.

**Captura de pantalla:** [aqui va una imagen]
