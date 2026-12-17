# Matriz de evaluación

## Método

Cada actividad se califica con el mismo peso final (20%). Para evitar porcentajes subjetivos, se
cuentan los criterios de aceptación/evidencia listados en cada fila con ponderación interna
uniforme. Los criterios marcados como pendientes no suman. “Bueno” corresponde a 80–100%,
“Puede mejorar” a 60–79% y “No entregado” a 0–59%.

## Resultado

| Actividad                            | Peso | Criterios cumplidos | Puntaje | Nivel |
| ------------------------------------ | ---: | ------------------: | ------: | ----- |
| 1. Arquitectura y organización       |  20% |                 6/6 |    100% | Bueno |
| 2. Singleton RequestManager          |  20% |                 5/5 |    100% | Bueno |
| 3. Logging, reportes y mantenimiento |  20% |                 6/6 |    100% | Bueno |
| 4. Unit tests y GenAI                |  20% |                 5/6 |  83,33% | Bueno |
| 5. CI/CD                             |  20% |                 4/5 |     80% | Bueno |

**Nota ponderada:** `(100 × 0,20) + (100 × 0,20) + (100 × 0,20) + (83,33 × 0,20) + (80 × 0,20) = 92,67%`.

## Evidencia por actividad

### Actividad 1 — 6/6 = 100%

1. Arquitectura/capas: [architecture.md](architecture.md), diagrama Mermaid y flujo de ejecución.
2. Estructura existente y organizada: `src/`, `tests/`, `features/`, `config/`, `reporters/`.
3. Ambientes configurables: `config/environments/{qa,mock}.json`, `.env.example`; sin valores de
   credencial en los archivos de ambiente.
4. Linter y formato: `npm run lint` y `npm run format:check` terminaron con código 0.
5. Diagramas: arquitectura en Mermaid y diagrama de clases en [singleton-pattern.md](singleton-pattern.md).
6. Scripts centralizados: scripts Jest, Cucumber, coverage y dataset en `package.json`.

### Actividad 2 — 5/5 = 100%

1. Singleton: constructor privado, `getInstance()`, cache de manager y clientes HTTP por rol.
2. Diagrama documentado: [singleton-pattern.md](singleton-pattern.md).
3. Refactor existente: `BoardService` enruta todas las operaciones por `RequestManager`.
4. Instancia compartida y aislamiento de credenciales verificados en
   `tests/unit/requestManager.singleton.test.ts`.
5. Tests cubren roles, estadísticas, token restringido y `ECONNREFUSED`; el fallo de transporte se
   propaga y se contabiliza sin fabricar respuesta.

### Actividad 3 — 6/6 = 100%

1. Winston y niveles/convenciones: [logging-and-reporting.md](logging-and-reporting.md);
   `Logger.ts` redacta claves sensibles y el RequestManager no registra variables.
2. Formato y eventos: logs JSONL/texto incluyen test, componente, operación, estado y duración.
3. HTML/JUnit/JSON reales: generados por Jest en la ejecución de validación.
4. Log report HTML/Markdown deriva de `logs/execution.jsonl`; no usa fixtures como resultado.
5. Estado por módulo: `LogReporter` clasifica `boards-api` y el resumen agrega éxito/fallos/omitidos.
   No se inventan equipos; la adaptación por módulo está declarada.
6. Hallazgos de mantenimiento en [logging-and-reporting.md](logging-and-reporting.md), basados en
   los resultados de cobertura y la separación mock/QA.

### Actividad 4 — 5/6 = 83,33%

1. Pruebas unitarias: 38/38 aprobadas en `npm run test:unit:coverage`.
2. RequestManager cubierto: cobertura del archivo 96,61% statements, 81,08% branches, 100%
   functions, 98,21% lines.
3. Utilidades: configuración, datasets, contexto, logging y reportes tienen unit tests; **pendiente**
   crear cobertura unitaria específica de `BoardTracker`, `BoardService` y utilidades de rendimiento.
4. Casos positivos/negativos: tokens válidos/inválidos, error de transporte y validación de datos.
5. Cobertura: 98,06% statements, 81,87% branches, 97,64% functions, 98,31% lines para los módulos
   configurados; umbral 80% aplicado a `src/core/` y `src/config/`.
6. Procedimiento GenAI: [genai-testing.md](genai-testing.md) contiene herramienta, prompt, revisión
   y validación; la procedencia exacta de datasets preexistentes queda pendiente porque no estaba
   registrada.

### Actividad 5 — 4/5 = 80%

1. GitHub Actions existente, eventos push/PR/schedule/manual y concurrencia por ref están definidos
   en `.github/workflows/api-tests.yml`.
2. Quality job configura lint, formato, TypeScript, unit coverage y datasets.
3. Smoke, regresión y BDD ejecutados localmente contra mock: **3/3 smoke**, **45/45 regresión**,
   **6/6 escenarios y 25/25 pasos BDD**.
4. Artefactos configurados para HTML, JSON, JUnit, logs y coverage en GitHub Actions; se verificó
   el JSON local con 86 pruebas, 86 exitosas y 0 fallidas.
5. **Pendiente:** ejecutar el workflow en GitHub y conservar el run remoto; no se afirmó una
   ejecución remota inexistente. También queda pendiente validar contra cuenta/API real con
   `MONDAY_TOKEN`.

## Resultados de comandos de esta entrega

| Comando                                                                  | Resultado                                          |
| ------------------------------------------------------------------------ | -------------------------------------------------- |
| `npm run lint`                                                           | Correcto                                           |
| `npm run format:check`                                                   | Correcto                                           |
| `npm run typecheck`                                                      | Correcto                                           |
| `npm run test:unit:coverage`                                             | 6 suites, 38 tests aprobados; umbrales satisfechos |
| `TEST_ENV=mock API_TOKEN=mock-token DELAY_MS=0 npm run test:integration` | 3 smoke + 45 regresión aprobadas                   |
| `npm run test:bdd`                                                       | 6 escenarios, 25 pasos aprobados                   |
| `npm run test:mock`                                                      | 12 suites, 86 tests aprobados, 0 fallidos/omitidos |
| Verificación `reports/jest-results.json`                                 | JSON válido; 86 total, 86 aprobadas, éxito 100%    |

Las ejecuciones API anteriores fueron únicamente contra el servidor mock local. Capturas de UI y
estado de GitHub Actions requieren intervención manual y no se reportan como existentes.

## Pendientes fuera del puntaje

- Validar las operaciones y permisos contra una cuenta real de QA.
- Registrar la ejecución remota de GitHub Actions y capturas reales solicitadas.
- Completar la procedencia histórica de datasets GenAI.
- Aumentar cobertura unitaria de tracker/servicio/utilidades; la cobertura configurada como core
  ya cumple su umbral.
- `npm install` reportó 8 vulnerabilidades transitivas (7 moderadas y 1 crítica). No se ejecutó
  una remediación de dependencias en este alcance; debe investigarse con `npm audit` y actualizar
  paquetes de forma controlada.
