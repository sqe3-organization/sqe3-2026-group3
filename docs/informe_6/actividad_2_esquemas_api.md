# Actividad 2 - Verificación de esquemas de API

## Objetivo

Validar respuestas GraphQL mediante contratos JSON reutilizables.

## Herramienta seleccionada

Se utiliza AJV 8 porque ya forma parte de las dependencias existentes y soporta Draft moderno, tipos, formatos, arrays, objetos anidados y `allErrors`. Se evita introducir Zod u otra dependencia redundante.

No se encontró un contrato OpenAPI 3.x versionado en el repositorio. Como alternativa coherente se mantienen esquemas JSON locales derivados de las respuestas reales observadas y ya utilizados por el framework.

## Implementación

`src/schemas/validate.ts` crea una instancia AJV única y exporta `validateBoard` y `validateGraphQLError`. `src/schemas/board.schema.ts` conserva el contrato de board. Las pruebas negativas están en `tests/unit/schemaValidation.test.ts`.

Se verifican propiedad obligatoria, tipo incorrecto, patrón de ID, enums, datos adicionales permitidos, estructura de error y error válido.

## Comandos

```bash
npm run test:unit
npm run test:unit:coverage
```

## Evidencias

### Evidencia 1 — Herramienta seleccionada

**Descripción:** Dependencia AJV y uso compartido del validador.

**Comando ejecutado:** `npm run test:unit`

**Resultado esperado/obtenido:** Las pruebas de esquema pasaron.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 2 — Esquemas

**Descripción:** `board.schema.ts` y `graphQLErrorSchema`.

**Comando ejecutado:** `npm run test:unit`

**Resultado esperado/obtenido:** Contratos compilados una sola vez.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 3 — Validador

**Descripción:** Instancia AJV con `allErrors` y validadores exportados.

**Comando ejecutado:** `npm run test:unit:coverage`

**Resultado esperado/obtenido:** Validadores cargados y cubiertos.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 4 — Respuestas satisfactorias

**Descripción:** Resultado positivo de board válido y error GraphQL válido.

**Comando ejecutado:** `npm run test:unit`

**Resultado esperado/obtenido:** Ambos contratos deben devolver `true`.

**Captura de pantalla:** [aqui va una imagen]

### Evidencia 5 — Respuestas no satisfactorias controladas

**Descripción:** Faltan campos, ID con formato incorrecto, tipo erróneo y error incompleto.

**Comando ejecutado:** `npm run test:unit`

**Resultado esperado/obtenido:** 4 casos negativos detectados por AJV y una estructura de error negativa controlada.

**Captura de pantalla:** [aqui va una imagen]
