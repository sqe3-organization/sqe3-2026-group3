# RequestManager y Singleton

`RequestManager` tiene constructor privado, instancia estática y `getInstance()`. Las llamadas
comparten una única instancia de manager. Esa instancia reutiliza un cliente Axios por rol
(`valid`, `invalid`, `restricted`) para aislar credenciales negativas y restringidas; no crea un
cliente por prueba.

```mermaid
classDiagram
  class BoardService {
    +me(auth)
    +create(input, auth)
    +getById(id, auth)
    +rename(id, name)
  }
  class RequestManager {
    -instance
    -clients
    -stats
    -constructor()
    +getInstance()
    +getClient(role)
    +send(query, variables, options)
    +getStats()
    +resetStats()
    +resetInstance()
  }
  class AxiosInstance
  class Config
  class Logger
  BoardService --> RequestManager : getInstance
  RequestManager --> AxiosInstance : cache por AuthRole
  RequestManager --> Config : URL / timeout / versión
  RequestManager --> Logger : eventos HTTP
```

La configuración central fija URL, timeout, headers JSON y `API-Version`; el token se selecciona
por rol. Las respuestas HTTP (incluidos errores HTTP y GraphQL) se devuelven como `GqlResult`.
Errores de transporte actualizan métricas `networkErrors`, se registran sin datos de variables y se
propagan sin una respuesta ficticia.

`resetInstance()` está expuesto para aislamiento de pruebas unitarias y Cucumber. No se invoca en
flujo productivo. `resetStats()` limpia métricas sin destruir clientes.

## Verificación

`tests/unit/requestManager.singleton.test.ts` comprueba identidad del Singleton, aislamiento de
clientes por rol, credenciales correctas/incorrectas, estadísticas, propagación de error de red y
validación del token restringido.

## Captura pendiente

**aqui va una imagen del proceso**

Agregar una captura del diagrama de clase y de la ejecución exitosa de las pruebas Singleton.
