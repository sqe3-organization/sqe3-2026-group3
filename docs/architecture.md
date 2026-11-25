# Arquitectura del framework

## Alcance

El código cubre pruebas de la API GraphQL de monday.com, con operaciones Boards y consulta de la
identidad autenticada. Jest organiza pruebas unitarias y de API; Cucumber ejecuta escenarios Gherkin
contra el mismo servicio de dominio. No hay endpoints de sesión/login de usuario ni otros dominios
de aplicación implementados.

## Capas y flujo

```mermaid
flowchart LR
  T[Pruebas Jest / Cucumber] --> S[BoardService]
  S --> Q[Queries GraphQL]
  S --> R[RequestManager Singleton]
  R --> A[Axios por rol de autenticación]
  A --> M[API monday.com o mock local]
  R --> L[Logger Winston]
  S --> V[Ajv: validación de respuestas]
  T --> C[Config de ambiente]
  C --> R
  L --> J[Logs JSONL y texto]
  J --> P[Reportes HTML / Markdown]
  T --> H[Reportes Jest: HTML / JUnit / JSON]
```

Responsabilidades: `config` resuelve ambiente y overrides; `queries` mantiene operaciones GraphQL;
`services` compone los casos de uso; `core` centraliza transporte, métricas y errores; `schemas`
valida estructuras; `logger` evita exponer valores sensibles; `reporting` resume eventos observados.

## Organización de carpetas

```mermaid
flowchart TD
  root[monday-api-automation]
  root --> src[src]
  root --> tests[tests]
  root --> features[features]
  root --> config[config/environments]
  root --> data[data/datasets]
  root --> docs[docs]
  root --> reporters[reporters]
  root --> scripts[scripts]
  root --> mock[mock]
  src --> core[src/core]
  src --> service[src/services]
  src --> query[src/queries]
  src --> schemas[src/schemas]
  src --> cross[src/config · logger · context · reporting · utils]
  tests --> unit[tests/unit]
  tests --> api[tests/boards]
  tests --> support[tests/support]
  features --> gherkin[.feature]
  features --> steps[step definitions]
```

## Flujo de pruebas

```mermaid
sequenceDiagram
  participant Jest as Jest/Cucumber
  participant S as BoardService
  participant R as RequestManager
  participant A as Axios
  participant API as monday.com/mock
  participant L as Logger
  Jest->>S: invoca operación
  S->>R: query + variables + rol
  R->>A: POST GraphQL con config centralizada
  A->>API: petición HTTP
  API-->>A: respuesta HTTP/GraphQL
  A-->>R: AxiosResponse
  R->>L: duración, estado y outcome (sin variables)
  R-->>S: GqlResult o error de transporte propagado
  S-->>Jest: resultado verificable
```

## Ambientes

`config/environments/qa.json` define endpoint de QA y `mock.json` el servidor local. `TEST_ENV`
selecciona el JSON; variables de proceso sobrescriben valores no secretos. Secretos como
`API_TOKEN` solo vienen del entorno/`.env` y nunca están en los JSON. No se creó staging: el
repositorio no tiene un endpoint o cuenta staging identificados.

## Captura pendiente

**aqui va una imagen del proceso**

Agregar una captura del diagrama Mermaid renderizado y del árbol de carpetas. Debe mostrar las
fronteras entre pruebas, servicios, núcleo HTTP, configuración y reportes; la captura aún no está
disponible.
