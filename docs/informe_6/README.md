# Informe técnico - Laboratorio 6

## Portada

- **Laboratorio:** Automatización avanzada de pruebas API
- **Estudiante:** ____________________
- **Asignatura:** ____________________
- **Docente:** ____________________
- **Fecha:** 6 de diciembre de 2026

## Introducción

Este informe documenta la implementación directa de las cinco actividades solicitadas sobre el repositorio `monday-api-automation`. El proyecto se ejecutó contra su mock local para evitar datos reales de producción y credenciales reales.

## Objetivos

Completar medición de cobertura, validación de esquemas, control de fallos, ejecución paralela y auditoría integral del framework, verificando cada capacidad con ejecuciones reproducibles.

## Framework descrito

La solución es Node.js 20 y TypeScript 5.9 con Jest 29 y ts-jest. Utiliza Axios, AJV 8, Winston, Cucumber y un mock HTTP local. El diseño separa configuración, contexto, cliente HTTP, servicios, queries, esquemas, datos y reportes.

## Desarrollo

- [Actividad 1 - Cobertura](actividad_1_cobertura.md)
- [Actividad 2 - Esquemas API](actividad_2_esquemas_api.md)
- [Actividad 3 - Fail Fast y Soft Assertions](actividad_3_fail_fast_soft_assertions.md)
- [Actividad 4 - Ejecución paralela](actividad_4_ejecucion_paralela.md)
- [Actividad 5 - Auditoría](actividad_5_auditoria_framework.md)
- [Resultados consolidados](resultados_ejecucion.md)

## Resultados generales

Se añadieron y verificaron validaciones AJV reutilizables, una clase `SoftAssertions`, scripts de cobertura y paralelismo, demostraciones aisladas de Fail Fast y configuración de CI. Las pruebas unitarias finalizaron con 46/46 satisfactorias. La regresión mock finalizó con 45/45 satisfactorias. La validación no produjo cambios pendientes de corrección conocidos.

## Conclusiones

El framework conserva Jest como runner principal y mejora capacidades sin sustituir tecnologías. La integración de Cucumber, Axios y AJV sigue vigente. El mock local permite ejecuciones deterministas y el pipeline sigue siendo compatible con Node 20.

## Recomendaciones

1. Mantener los umbrales globales y extenderlos a servicios y utilidades.
2. Crear un contrato OpenAPI versionado si la API de mañana dispone de uno.
3. Ejecutar pruebas API paralelas solo con aislamiento confirmado.
4. Revisar periódicamente los reportes y la cobertura de operaciones GraphQL.

### Evidencia 1 — Resumen del laboratorio

**Descripción:** Captura del estado final del informe y del resultado general.

**Comando ejecutado:**

```bash
npm run validate
```

**Resultado esperado/obtenido:** Validación principal de lint, formato, tipado y pruebas unitarias.

**Captura de pantalla:**

[aqui va una imagen]
