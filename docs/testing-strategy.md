# Estrategia de pruebas

## Clasificación implementada

| Tipo/grupo        | Ubicación                   | Propósito                                                                                              | Comando                   |
| ----------------- | --------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------- |
| Unitarias         | `tests/unit/`               | Configuración, Singleton/HTTP, logger, reportes, contexto y datasets con dependencias aisladas/locales | `npm run test:unit`       |
| API / integración | `tests/boards/`             | Operaciones de Boards e identidad contra API real o mock explícito                                     | `npm run test:api`        |
| Smoke             | `tests/boards/auth.test.ts` | Identidad con token válido y rechazo de token inválido; token restringido opcional                     | `npm run test:smoke`      |
| Regression        | Resto de `tests/boards/`    | CRUD, límites, validación de respuesta, datasets y flujo E2E                                           | `npm run test:regression` |
| BDD               | `features/`                 | Comportamientos de autenticación, identidad, transporte y recurso privado                              | `npm run test:bdd`        |

Smoke verifica lo mínimo crítico de autenticación. Regression excluye el archivo de autenticación y
cubre los flujos funcionales de Boards. `test:integration` encadena ambos grupos; define
`TEST_ENV=mock` para una corrida local sin tráfico externo.

## Aislamiento y datos

Las unitarias no llaman a servicios externos: RequestManager usa un servidor HTTP local o una URL
cerrada para casos de error. Las pruebas API crean nombres únicos, registran recursos y los limpian
con `BoardTracker`/fixtures. Casos que requieren permisos se omiten mediante capacidades declaradas,
no por errores ocultos. Cucumber usa el mock en este pipeline local.

## Limitaciones verificables

- El mock imita solo operaciones utilizadas por esta suite. Un pase contra el mock no acredita
  disponibilidad, permisos, contrato completo ni comportamiento de monday.com.
- Las pruebas contra la API real dependen de la cuenta, token y límites de complejidad; no se
  ejecutaron durante la validación local.
- La funcionalidad de sesiones/login no existe en el contrato actual; la característica de sesión
  expresa que el acceso API es stateless y basado en token.

## Captura pendiente

**aqui va una imagen del proceso**

Agregar una captura del resumen Jest que muestre suite, cantidad y estados de pruebas tras una
ejecución local. No se adjunta una captura en esta entrega.
