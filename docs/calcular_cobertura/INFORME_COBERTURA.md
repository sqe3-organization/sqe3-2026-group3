# Informe académico de cobertura de pruebas

## 1. Datos del proyecto y alcance

- **Proyecto:** `monday-api-automation`
- **Propósito:** automatización de pruebas de la API GraphQL de monday.com, actualmente enfocada en Boards.
- **Lenguaje y plataforma:** TypeScript sobre Node.js.
- **Repositorio evaluado:** `/home/msplox/Videos/monday-api-automation_v2/monday-api-automation`
- **Rama:** `feature/lab7_postman-performance`
- **Commit evaluado:** `ab6df2c8fb37f6b88f591617d397f1cbffc55dbc`
- **Fecha de evaluación:** 2026-12-13
- **Alcance funcional principal:** operaciones de identidad y Boards disponibles en [src/queries/boards.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/src/queries/boards.ts).
- **Tipos de interfaz examinados:** API GraphQL, no REST. Las operaciones se envían mediante `POST` a la URL base configurada.
- **Entornos:**
  - QA real: `https://api.monday.com/v2`, requiere `API_TOKEN`.
  - Mock local: `http://localhost:4000`, definido en [mock/server.js](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/mock/server.js).

Este informe no supone cobertura adicional a partir de nombres de archivos. Las afirmaciones se basan en las aserciones inspeccionadas y en reportes existentes.

## 2. Herramientas y entorno de ejecución

| Componente | Evidencia/configuración |
|---|---|
| Node.js | `v23.5.0` detectado; el proyecto declara Node.js 20 o superior en [package.json](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/package.json) |
| npm | `11.0.0` detectado |
| Framework de pruebas unitarias/API | Jest 29.7.0 |
| BDD | Cucumber 11.3.0 con Gherkin |
| Cliente HTTP | Axios 1.21.1 |
| Validación de datos | Ajv |
| Cobertura de código | Istanbul/Jest, configurado en [jest.config.js](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/jest.config.js) |
| Reporte JUnit/HTML/JSON | `jest-junit`, `jest-html-reporters` y reporters propios |

Variables requeridas identificadas, sin mostrar valores:

- `TEST_ENV`
- `API_TOKEN`
- `INVALID_TOKEN`
- `RESTRICTED_TOKEN`
- `BASE_URL`
- `API_VERSION`
- `TIMEOUT_MS`
- `DELAY_MS`
- `LOG_LEVEL`
- `LOG_CONSOLE_LEVEL`
- `LOG_DIR`
- `CAP_PRIVATE_BOARDS`
- `CAP_UPDATE_BOARD`

Existe `.env`, pero no se inspeccionaron ni revelaron sus valores. Para QA real no se encontró `API_TOKEN` exportada en el entorno de shell.

## 3. Inventario de endpoints y métodos

Aunque el proyecto usa GraphQL, la siguiente matriz traduce las operaciones examinadas a la combinación “URL base + método HTTP”.

| Operación | Método | URL/forma de operación | Prueba escrita |
|---|---|---|---|
| Identidad | `POST` | Base QA `/v2`; base mock `/`; operación `me` | Sí |
| Crear board | `POST` | Base QA `/v2`; base mock `/`; operación `create_board` | Sí |
| Leer board por ID | `POST` | Base QA `/v2`; base mock `/`; operación `boards(ids)` | Sí |
| Listar boards | `POST` | Base QA `/v2`; base mock `/`; operación `boards(limit)` | Sí |
| Actualizar nombre | `POST` | Base QA `/v2`; base mock `/`; operación `update_board` | Sí |
| Archivar board | `POST` | Base QA `/v2`; base mock `/`; operación `archive_board` | Sí |
| Eliminar board | `POST` | Base QA `/v2`; base mock `/`; operación `delete_board` | Sí |

El método HTTP real se confirma en [src/core/RequestManager.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/src/core/RequestManager.ts). No se identifica una API REST con rutas HTTP separadas.

## 4. Inventario de pruebas escritas y automatizadas

### 4.1 Jest/API

Las pruebas escritas están en `tests/boards/`:

- [tests/boards/auth.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/auth.test.ts): identidad y autorización.
- [tests/boards/create.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/create.test.ts): creación y validaciones.
- [tests/boards/create-dataset.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/create-dataset.test.ts): casos parametrizados.
- [tests/boards/read.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/read.test.ts): consulta individual y listado.
- [tests/boards/update-archive.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/update-archive.test.ts): actualización y archivo.
- [tests/boards/e2e.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/e2e.test.ts): flujo CRUD completo.

La ejecución histórica registrada por [reports/junit.xml](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/reports/junit.xml) contiene 48 casos API: 47 aprobados y 1 fallido. Este reporte no se presentó como una ejecución realizada en esta evaluación.

### 4.2 Cucumber/BDD

Hay 9 archivos Gherkin bajo [features/](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/features):

- `features/authentication.feature`
- `features/boards/create.feature`
- `features/boards/read_update.feature`
- `features/boards/regression.feature`
- `features/boards/smoke.feature`
- `features/http-requests.feature`
- `features/protected-resources.feature`
- `features/session.feature`
- `features/users.feature`

Son pruebas escritas en Gherkin y automatizadas mediante [features/steps/api.steps.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/features/steps/api.steps.ts). No se encontró en la evidencia disponible un resumen Cucumber con cantidades aprobadas/fallidas/omitidas. Por ello, los escenarios BDD no se suman a la tasa de aprobación sin ejecución comprobada.

### 4.3 Pruebas unitarias

Las pruebas unitarias están en `tests/unit/`. Un reporte nuevo no fue generado, por lo que su aprobación o resultado actual se considera no medido. La cobertura de código existente se describe en la sección 9.

## 5. Método y fórmulas utilizadas

### A. Cobertura de operaciones

```text
(combinaciones endpoint-método con al menos una prueba / total de combinaciones endpoint-método) × 100
```

Se cuentan las operaciones reales identificadas en el servicio. Para GraphQL se agrupa el método `POST` por operación porque todas comparten la URL base.

### B. Cobertura de escenarios

```text
(escenarios aplicables con al menos una prueba / total de escenarios aplicables identificados) × 100
```

Se adoptó una granularidad por comportamiento de negocio, no por cada fila de dataset. Los casos parametrizados contribuyen evidencia dentro de cada familia; no se duplican por fila. Los escenarios de login/sesión no se cuentan como endpoints inexistentes. `session.feature` documenta el modelo stateless y no crea una operación inventada.

### C. Cobertura de código

```text
statement = coveredstatements / statements × 100
branches = coveredconditionals / conditionals × 100
functions = coveredmethods / methods × 100
lines = líneas cubiertas / líneas encontradas × 100
```

### D. Tasa de aprobación

```text
(pruebas aprobadas / pruebas ejecutadas) × 100
```

No ejecutadas, omitidas y fallidas se reportan por separado.

## 6. Matriz de trazabilidad

| ID | Endpoint/operación | Método | Escenario | Resultado esperado | Prueba escrita | Prueba automatizada | Resultado de ejecución | Evidencia |
|---|---|---|---|---|---|---|---|---|
| T-01 | me | POST | Identidad válida | HTTP 200, usuario válido | AUTH-001 | Sí, Jest | 47/48; caso aprobado según JUnit | [tests/boards/auth.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/auth.test.ts), prueba `AUTH-001` |
| T-02 | me | POST | Token inválido | HTTP 401, código `NOT_AUTHENTICATED` | TC-BOARDS-011 | Sí, Jest | Aprobado según JUnit | [tests/boards/auth.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/auth.test.ts), prueba `TC-BOARDS-011` |
| T-03 | create_board | POST | Permiso restringido | Error GraphQL de autorización | TC-BOARDS-012 | Sí, Jest, condicionado por `RESTRICTED_TOKEN` | Fallido según JUnit | [tests/boards/auth.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/auth.test.ts), prueba `TC-BOARDS-012`; [reports/junit.xml](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/reports/junit.xml) |
| T-04 | create_board | POST | Board público con nombre válido | HTTP 200, board válido | TC-BOARDS-001 | Sí, Jest | Aprobado según JUnit | [tests/boards/create.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/create.test.ts), prueba `TC-BOARDS-001` |
| T-05 | create_board | POST | Board privado | HTTP 200 o 403 controlado, según capacidad | TC-BOARDS-002 | Sí, Jest, condicionado por `CAP_PRIVATE_BOARDS` | Aprobado según JUnit | [tests/boards/create.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/create.test.ts), prueba `TC-BOARDS-002` |
| T-06 | create_board | POST | Descripción | Descripción preservada | TC-BOARDS-003 | Sí, Jest | Aprobado según JUnit | [tests/boards/create.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/create.test.ts), prueba `TC-BOARDS-003` |
| T-07 | create_board | POST | Nombre vacío | Rechazo con `CreateBoardException` | TC-BOARDS-008 | Sí, Jest | Aprobado según JUnit | [tests/boards/create.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/create.test.ts), prueba `TC-BOARDS-008` |
| T-08 | create_board | POST | Nombre >255 caracteres | Rechazo con `CreateBoardException` | TC-BOARDS-009 | Sí, Jest | Aprobado según JUnit | [tests/boards/create.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/create.test.ts), prueba `TC-BOARDS-009` |
| T-09 | create_board | POST | `board_kind` inválido | Error que contiene `BoardKind` | TC-BOARDS-013 | Sí, Jest | Aprobado según JUnit | [tests/boards/create.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/create.test.ts), prueba `TC-BOARDS-013` |
| T-10 | create_board | POST | Nombres duplicados | Se permite crear nombres duplicados | TC-BOARDS-014 | Sí, Jest | Aprobado según JUnit | [tests/boards/create.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/create.test.ts), prueba `TC-BOARDS-014` |
| T-11 | create_board | POST | Límite exacto de 255 caracteres | Comportamiento según dataset | DS-NAME-011 | Sí, data-driven Jest | Aprobado según JUnit | [tests/boards/create-dataset.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/create-dataset.test.ts), `DS-NAME-011` |
| T-12 | create_board | POST | 256 caracteres | Rechazo esperado; caso incluye validación de límite | DS-NAME-012 | Sí, data-driven Jest | Aprobado según JUnit | [tests/boards/create-dataset.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/create-dataset.test.ts), `DS-NAME-012` |
| T-13 | boards(ids) | POST | Board existente por ID | HTTP 200, un board con ID y nombre esperados | TC-BOARDS-004 | Sí, Jest | Aprobado según JUnit | [tests/boards/read.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/read.test.ts), prueba `TC-BOARDS-004` |
| T-14 | boards(limit) | POST | Límite de listado | Array con longitud ≤5 | TC-BOARDS-005 | Sí, Jest | Aprobado según JUnit | [tests/boards/read.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/read.test.ts), prueba `TC-BOARDS-005` |
| T-15 | boards(ids) | POST | ID inexistente | Array vacío | TC-BOARDS-010 | Sí, Jest | Aprobado según JUnit | [tests/boards/read.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/read.test.ts), prueba `TC-BOARDS-010` |
| T-16 | update_board | POST | Renombrar board existente | Nombre actualizado y verificable por lectura | TC-BOARDS-006 | Sí, Jest, condicionado por `CAP_UPDATE_BOARD` | Aprobado según JUnit | [tests/boards/update-archive.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/update-archive.test.ts), prueba `TC-BOARDS-006` |
| T-17 | archive_board | POST | Archivar board | Estado `archived` y persistencia | TC-BOARDS-007 | Sí, Jest | Aprobado según JUnit | [tests/boards/update-archive.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/update-archive.test.ts), prueba `TC-BOARDS-007` |
| T-18 | delete_board | POST | Eliminar y confirmar | El board deja de aparecer activo | Paso 5 E2E | Sí, Jest | Aprobado según JUnit | [tests/boards/e2e.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/e2e.test.ts), `step 5` |
| T-19 | create/read/update/archive/delete | POST | Flujo CRUD completo | Cada paso conserva el ID y estado esperado | Pasos 1-5 E2E | Sí, Jest | 5 casos aprobados según JUnit | [tests/boards/e2e.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/e2e.test.ts) |
| T-20 | `/v2` GraphQL; operaciones varias | POST | Sin operación de login/sesión | Modelo stateless con token; no existe endpoint de sesión | `session.feature` | Sí, BDD escrito; ejecución Cucumber no comprobada | No medido | [features/session.feature](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/features/session.feature) |

## 7. Comandos ejecutados y resultados

### Comandos ejecutados durante esta evaluación

```text
git branch --show-current
git rev-parse HEAD
git status --short
find src tests features mock config -type f -not -path '*/node_modules/*' | sort
node -v
npm -v
```

No se ejecutó ninguna suite Jest o Cucumber en esta evaluación. Se tomó esta decisión para conservar intactos logs, reportes, cobertura y datos del proyecto; el informe solo crea el archivo solicitado.

### Comandos de reproducción definidos por el proyecto

```bash
# Suite integrada local segura: inicia y detiene el mock
npm run test:integration

# Cobertura unitaria/Jest
npm run test:unit:coverage

# BDD contra mock
npm run mock
npm run test:bdd

# Validación estática y unitarias
npm run validate
```

Estos comandos no fueron ejecutados por la presente evaluación. Antes de ejecutarlos, otro integrante puede conservar o limpiar reportes si el flujo local lo requiere.

## 8. Cálculo de cobertura funcional y de escenarios

### 8.1 Cobertura de operaciones

El inventario contiene 7 operaciones distintas y las 7 tienen al menos una prueba escrita relevante.

```text
(7 operaciones cubiertas / 7 operaciones totales) × 100
= 100.00 % = 7/7
```

No se puede interpretar esto como cobertura completa del contrato monday.com: el alcance actual es el conjunto de operaciones definido por el repositorio.

### 8.2 Cobertura de escenarios

Se identificaron 18 escenarios aplicables, descritos en la matriz como familias T-01 a T-18. Los 18 tienen al menos una prueba escrita.

```text
(18 escenarios cubiertos / 18 escenarios aplicables) × 100
= 100.00 % = 18/18
```

**Importante:** esta cobertura representa prueba escrita, no aprobación. El caso de permiso restringido tiene una prueba escrita pero un resultado fallido en el reporte histórico.

Exclusiones N/A:

- Login/sesión: N/A, porque no existe operación de sesión en el contrato; se excluye del denominador.
- Operaciones privadas/update: no se excluyen por defecto; se cuentan como aplicables a nivel funcional, condicionadas por los flags de capacidad.

## 9. Reporte de cobertura de código

Existe una ejecución histórica de cobertura en [coverage/clover.xml](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/coverage/clover.xml) y [coverage/lcov.info](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/coverage/lcov.info). Los archivos tienen fecha 2026-12-07, por lo que no representan una ejecución fresca contra el commit actual.

| Métrica | Cubiertos | Totales | Porcentaje |
|---|---:|---:|---:|
| Statements | 250 | 255 | 98.04 % = 250/255 |
| Branches / conditionals | 125 | 153 | 81.70 % = 125/153 |
| Functions / methods | 89 | 92 | 96.74 % = 89/92 |
| Lines | 250 | 255 | 98.04 % = 250/255 |

El alcance configurado incluye `src/config`, `src/core`, `src/logger`, `src/reporting`, `src/schemas` y `src/testing`. No incluye servicios ni pruebas API como cobertura de código.

**Cobertura de código nueva:** No medida en esta evaluación. Los porcentajes anteriores provienen de artefactos existentes y deben repetirse con `npm run test:unit:coverage` para asociarlos al commit evaluado.

## 10. Tasa de aprobación de pruebas

La única evidencia de ejecución completa disponible para el grupo API es [reports/jest-results.json](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/reports/jest-results.json):

| Estado | Cantidad |
|---|---:|
| Ejecutadas | 48 |
| Aprobadas | 47 |
| Fallidas | 1 |
| Omitidas | 0 |
| No ejecutadas en esta evaluación | Suite actual: No medido |

```text
(47 aprobadas / 48 ejecutadas) × 100
= 97.92 % = 47/48
```

El fallo observado corresponde a `TC-BOARDS-012`, operación sin permiso `boards:write`, y quedó registrado en [reports/junit.xml](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/reports/junit.xml).

La tasa no incluye pruebas unitarias ni Cucumber porque no existe un resumen ejecutado y cuantificado en la evidencia disponible.

## 11. Hallazgos, limitaciones y riesgos de medición

1. **Ejecución nueva no realizada:** no se comprobó el estado actual de Jest/Cucumber en el commit evaluado.
2. **Evidencia histórica:** JUnit y Jest JSON tienen una ejecución de 48 casos API el 2026-12-13, pero no se renovó en esta evaluación.
3. **Cobertura de código histórica:** los reportes son del 2026-12-07 y no están vinculados a un commit dentro del repositorio.
4. **QA real bloqueado por secreto:** no se encontró `API_TOKEN` exportada en el entorno. La ejecución QA no se realizó y no se simularon resultados reales.
5. **Mock disponible:** el proyecto configura el mock local y `npm run test:integration` es seguro para ejecutar sin credenciales reales. No se ejecutó para evitar generar/modificar artefactos.
6. **Caso restringido fallido:** el resultado esperado no se confirmó en el reporte histórico.
7. **BDD sin resumen:** existen features y step definitions, pero no hay resultados Cucumber cuantificados disponibles.
8. **Inventario de requisitos no completo:** no se encontró un catálogo formal independiente de requisitos/casos además de IDs TC/DS y features Gherkin. Se declara esta limitación.
9. **Pruebas manuales:** no se encontraron evidencias de capturas o ejecución manual en los archivos inspeccionados. Las referencias a capturas son pendientes en la documentación.
10. **Cobertura de API distinta de cobertura de código:** no se combinaron las métricas; se presentan por separado.

## 12. Plan de mejora priorizado

| Prioridad | Acción | Comando/evidencia esperada |
|---|---|---|
| P1 | Ejecutar la suite integrada contra mock y publicar JUnit/JSON sin secretos | `npm run test:integration` |
| P1 | Ejecutar cobertura unitaria en el commit evaluado | `npm run test:unit:coverage:json` |
| P1 | Investigar y repetir `TC-BOARDS-012` con `RESTRICTED_TOKEN` válido | [tests/boards/auth.test.ts](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/tests/boards/auth.test.ts) |
| P2 | Ejecutar Cucumber contra mock y guardar resumen | `npm run mock` seguido de `npm run test:bdd` |
| P2 | Incorporar casos negativos para `delete_board`, límites de actualización y estados inexistentes, solo con criterio documentado | Tests bajo `tests/boards/` |
| P2 | Crear inventario formal de requisitos con IDs, método y resultado esperado | Documentación nueva, sin modificar contratos existentes |
| P3 | Automatizar publicación de cobertura y conservación del commit asociado | CI existente |
| P3 | Separar ejecuciones QA real y mock en reportes | [docs/ci-cd.md](/home/msplox/Videos/monday-api-automation_v2/monday-api-automation/docs/ci-cd.md) |

## 13. Conclusión basada exclusivamente en resultados comprobados

- La cobertura funcional escrita de operaciones identificadas es **100.00 % = 7/7**.
- La cobertura escrita de escenarios agrupados aplicables es **100.00 % = 18/18**.
- Estos porcentajes indican presencia de pruebas, no aprobación ni calidad funcional completa.
- La tasa histórica de aprobación API disponible es **97.92 % = 47/48**, con 1 caso fallido y 0 omitidos en el reporte.
- La cobertura histórica de código reporta 98.04 % statements, 81.70 % branches, 96.74 % functions y 98.04 % lines.
- Ninguna métrica fue renovada contra el commit actual durante esta evaluación.
- No se completó una medición QA real por ausencia de `API_TOKEN`; no se ejecutó Cucumber ni unitarias nuevas; por tanto, esos estados se reportan como No medido o Pendiente, no como cero.
