# sqe3-2026-group3

## Team:

- Anthoaned.Zavala0724@jala.edu (UTC-3) / Confirmar si es correcto
- Esteban.Herrera0125@jala.edu (UTC-5)
- Samuel.Achi0125@jala.edu (UTC-4)
- Santiago.Saavedra0125@jala.edu (UTC-6) / Confirmar si es correcto
- Gianluca.Barreyro0125@jala.edu (UTC-3)

## Frameworks

- `jest-tests/`: API test framework in code (Jest + axios). See [jest-tests/docs/FRAMEWORK.md](jest-tests/docs/FRAMEWORK.md).
- `api-tests/`: first version in code (axios + Mocha + Chai) and Newman runs (Lab 3).
- `postman/`: Postman collections and environments (Lab 2).

# monday-api-automation

Framework de automatización de pruebas para la API GraphQL de monday.com, actualmente enfocado en
Boards. Centraliza el transporte HTTP, la configuración, validaciones, logging, reportes y ejecución
continua en GitHub Actions.

## Tecnologías y requisitos

- Node.js 20 o superior y npm.
- TypeScript, Jest, Cucumber/Gherkin, Axios, Ajv y Winston.
- ESLint y Prettier; GitHub Actions para CI.
- Token de API de una cuenta de pruebas para las ejecuciones contra monday.com. Las pruebas unitarias
  y las ejecuciones contra el servidor mock no necesitan credenciales reales.

## Instalación y configuración

```bash
npm ci
cp .env.example .env
# Completa API_TOKEN solo si probarás contra monday.com.
npm run validate
```

`.env` está ignorado por Git. No guardes tokens en código, logs ni reportes. Variables principales:

| Variable                                    | Uso                                                | Valor predeterminado          |
| ------------------------------------------- | -------------------------------------------------- | ----------------------------- |
| `TEST_ENV`                                  | Selecciona `qa` o `mock` en `config/environments/` | `qa`                          |
| `API_TOKEN`                                 | Token de cuenta de pruebas                         | No definido                   |
| `INVALID_TOKEN`                             | Token deliberadamente inválido para AUTH-001       | `invalid_token_123`           |
| `RESTRICTED_TOKEN`                          | Token de solo lectura opcional                     | No definido                   |
| `BASE_URL`, `API_VERSION`                   | Sobrescriben los valores del ambiente              | Valores del JSON seleccionado |
| `TIMEOUT_MS`, `DELAY_MS`                    | Timeout HTTP y pausa entre pruebas API             | Valores del ambiente          |
| `LOG_LEVEL`, `LOG_CONSOLE_LEVEL`, `LOG_DIR` | Nivel y destino del logging                        | `debug`, `warn`, `logs/`      |
| `CAP_PRIVATE_BOARDS`, `CAP_UPDATE_BOARD`    | Habilitan casos según permisos reales              | Capacidades del ambiente      |

El ambiente `qa` apunta a la API de monday.com. `mock` apunta a un servidor local que simula los
comportamientos usados por este conjunto; **no** constituye evidencia de que monday.com respondió.

## Organización y arquitectura

```text
config/environments/  configuración qa y mock (sin secretos)
data/datasets/        datasets JSON/CSV validados con Ajv
features/             escenarios Gherkin y step definitions de Cucumber
mock/                 servidor local para pruebas aisladas de monday.com
reporters/            reportes JSON de Jest y de logs
scripts/              validación de datasets y reporte de logs
src/config/           configuración de ambientes
src/core/             RequestManager Singleton y tipos de transporte
src/services/         operaciones de dominio (BoardService)
src/queries/           queries/mutations GraphQL
src/schemas/           validadores de respuesta
src/logger/            logger Winston y redacción de claves sensibles
src/reporting/         resumen HTML/Markdown basado en logs reales
tests/boards/          pruebas API funcionales
tests/unit/            pruebas aisladas del framework
tests/support/         precondiciones y limpieza de recursos de prueba
```

La arquitectura y sus flujos se detallan en [docs/architecture.md](docs/architecture.md). El
`RequestManager` es la única puerta de transporte HTTP; sus clientes se reutilizan por rol de
autenticación para evitar mezclar tokens.

## Ejecutar pruebas

```bash
npm run validate              # ESLint, Prettier, TypeScript y pruebas unitarias
npm run test:unit:coverage    # pruebas unitarias + cobertura de componentes centrales
npm run datasets:validate    # valida datasets antes de usarlos
```

### Integración local y BDD

`test:integration` configura `TEST_ENV=mock`, inicia el mock local y lo detiene al terminar; no
necesita credenciales reales ni otra terminal:

```bash
npm run test:integration
```

Para ejecutar suites individuales o BDD, inicia el mock en una terminal:

```bash
npm run mock
```

Y en otra terminal:

```bash
npm run test:smoke            # smoke de autenticación
npm run test:regression       # regresión de Boards, excluye el archivo smoke
npm run test:bdd              # ejecuta los .feature con Cucumber contra mock
npm run test:mock             # suite Jest completa contra mock (incluye pruebas unitarias)
```

`test:smoke`, `test:regression`, `test:bdd` y `test:mock` se ejecutan individualmente contra el
mock que debe iniciarse con `npm run mock`. Las pruebas QA necesitan `.env` con `API_TOKEN`; no se
ejecutan automáticamente contra monday.com durante esta validación local.

Smoke son las verificaciones críticas de identidad/autenticación. Regression contiene los casos
restantes de Boards. Integration ejecuta ambos grupos. Los tests unitarios no hacen llamadas HTTP
externas. Los cinco archivos `.feature` están conectados a step definitions y verifican
autenticación, acceso sin estado de sesión, consulta de usuario, transporte centralizado y boards
privados. No existe una API de sesión/login en el alcance actual; `session.feature` documenta y
verifica el modelo stateless en lugar de inventar una operación.

## Logging y reportes

Winston escribe logs estructurados en `logs/execution.log` y `logs/execution.jsonl`. Las claves
`token`, `authorization`, `password`, `secret` y `apikey` se enmascaran. Los reportes de Jest y
`LogReporter` se generan desde resultados/logs de la ejecución:

- `reports/report.html`: HTML de Jest.
- `reports/junit.xml`: JUnit XML.
- `reports/jest-results.json`: resumen JSON del reporter de Jest.
- `reports/log-report.html` y `reports/log-report.md`: estadísticas, casos y estado por módulo.
- `coverage/`: reporte HTML y resumen de cobertura de Jest.

Los reportes y logs locales están ignorados por Git. Usa `npm run report:logs` tras una ejecución
que haya producido `logs/execution.jsonl`.

## Calidad, cobertura y GenAI

`npm run test:unit:coverage` genera statements, branches, functions y lines, con umbrales configurados
para los módulos de configuración/core. La cobertura no representa cobertura de la API real.
Detalles y límites en [docs/coverage.md](docs/coverage.md).

Los datasets de `data/datasets/` están marcados en el código como generados con GenAI; la procedencia
histórica (modelo/prompt exactos) no está almacenada en el repositorio. La generación y revisión para
esta entrega se documentan separadamente en [docs/genai-testing.md](docs/genai-testing.md), sin
atribuirle falsamente la creación histórica de esos datos.

## CI/CD

`.github/workflows/api-tests.yml` ejecuta controles estáticos, unit tests con cobertura, smoke,
regresión y BDD contra el mock en CI; publica logs/reportes como artefactos. Las ejecuciones
programadas/manuales contra monday.com requieren el secreto GitHub `MONDAY_TOKEN`. Los resultados
del mock y de una cuenta real deben interpretarse por separado. Ver [docs/ci-cd.md](docs/ci-cd.md).

## Solución de problemas

- `Falta API_TOKEN`: añade un token de pruebas al `.env` solo para QA real; mock no requiere token
  real.
- `ECONNREFUSED localhost:4000`: inicia `npm run mock` para las suites individuales;
  `npm run test:integration` lo inicia automáticamente.
- Respuestas 403 en private/update: refleja los permisos de la cuenta. Ajusta las capacidades
  `CAP_PRIVATE_BOARDS`/`CAP_UPDATE_BOARD`; no desactives la prueba para ocultar el resultado.
- Error de tipo/ambiente: revisa `TEST_ENV`, el JSON correspondiente y ejecuta `npm run typecheck`.
- Las capturas son evidencia manual pendiente; no se generan ni declaran como realizadas por el
  pipeline.

## Documentación

- [Arquitectura](docs/architecture.md)
- [Estrategia de pruebas](docs/testing-strategy.md)
- [Patrón Singleton](docs/singleton-pattern.md)
- [Logging y reportes](docs/logging-and-reporting.md)
- [Cobertura](docs/coverage.md)
- [Pruebas GenAI](docs/genai-testing.md)
- [CI/CD](docs/ci-cd.md)
- [Matriz de evaluación](docs/evaluation-matrix.md)
