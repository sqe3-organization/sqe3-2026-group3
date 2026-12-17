# CI/CD

GitHub Actions es el proveedor ya adoptado por el repositorio; no se agrega otro. El workflow
`.github/workflows/api-tests.yml` responde a push a `main`, Pull Request, programación nocturna y
ejecución manual.

## Etapas

1. Quality: instala con `npm ci`; ejecuta ESLint, Prettier, TypeScript, unit tests/cobertura y
   validación de datasets.
2. Mock integration: inicia el servidor local; ejecuta smoke, regresión y BDD; conserva logs,
   reportes y cobertura como artefactos incluso si falla.
3. API real: en horario/manual usa `MONDAY_TOKEN` como secreto y ejecuta la suite API QA. No se
   ejecuta en PR desde forks ni se filtra el valor del secreto a los logs.

Las pruebas contra mock permiten validar CI sin exponer tokens o consumir cuotas, pero no reemplazan
la comprobación periódica contra el servicio real. El Job API requiere que `MONDAY_TOKEN` sea un
token vigente de una cuenta de pruebas; permisos faltantes producen fallos/omisiones identificables.

## Diagnóstico y mantenimiento

Jest publica HTML, JSON, JUnit y logs; la subida usa `if: always()` para conservar evidencia de
fallos. `concurrency` cancela ejecuciones previas equivalentes de la misma rama/PR. Los pull
requests de forks solo ejecutan los controles locales/mock.

La ejecución de este agente no tiene acceso al historial de runs de GitHub: el estado de CI remoto
debe consultarse en Actions después de publicar la rama.

**aqui va una imagen del proceso**

Agregar una captura de un run real de GitHub Actions con los jobs y artefactos. No se adjunta una
captura de un pipeline remoto en esta entrega.
