# Logging y reportes

## Convenciones

Logger está basado en Winston. Cada módulo crea `Logger.for('<componente>')`; los niveles son
`debug` (detalle), `info` (hitos/respuestas funcionales), `warn` (condición anómala que no detiene la
prueba) y `error` (fallo de transporte o test). El scope incorpora el ID de prueba y la duración de
la operación HTTP.

RequestManager registra operación, rol, estado HTTP, duración y clasificación `ok`, `http-error` o
`graphql-error`. No registra query ni variables. El formateador redacciona recursivamente claves
sensibles (`token`, `authorization`, `password`, `secret`, `apikey`). No pongas secretos dentro del
mensaje libre.

## Reportes basados en resultados reales

- `jest-html-reporters` genera `reports/report.html`.
- `jest-junit` genera `reports/junit.xml`.
- `JsonReporter` serializa suites y resultados entregados por Jest en
  `reports/jest-results.json`.
- `LogReporter` escribe el resumen de corrida en JSONL y genera `reports/log-report.html` y
  `reports/log-report.md` a partir de esos eventos.
- El resumen por grupo clasifica `boards-api`, `framework-unit` u `other`; no hay información de
  equipos reales. Esta clasificación es la adaptación explícita para el repositorio.
- El reporte incluye estado por test/módulo, duración, requests, niveles y solicitudes lentas.

Las salidas de `reports/`, `logs/` y `coverage/` son artefactos locales/CI, no fixtures versionados.
`npm run report:logs` falla con mensaje explícito si no existe un JSONL de entrada.

## Análisis de mantenimiento respaldado por la ejecución

La suite unitaria previa a estos cambios pasó 36/36. Su medición inicial cubrió 82,38% de statements
en `src/` completo, pero ramas quedaron en 75,4%; había módulos no cubiertos por esa selección
(servicios/utilidades). Por ello el umbral CI se restringe a componentes de configuración/core
medidos y se reportan cuatro métricas, sin atribuirles cobertura de comportamiento API. La última
medición se registra en `docs/evaluation-matrix.md` después de ejecutar la nueva configuración.

El riesgo operacional relevante es la dependencia de permisos/límites de una cuenta real; el mock
reduce ese riesgo en PR, pero exige validación real programada con secreto protegido.

## Capturas pendientes

**aqui va una imagen del proceso**

Agregar capturas del HTML/JUnit, JSON y resumen HTML de logs generado después de una ejecución.
