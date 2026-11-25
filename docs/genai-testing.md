# Uso de GenAI para pruebas

## Alcance y procedencia

Los comentarios existentes en `tests/boards/create-dataset.test.ts` y `data/datasets/` identifican
datasets como generados con GenAI. El repositorio no conserva el modelo, fecha ni prompt históricos;
por tanto no se atribuyen aquí esos datos a una herramienta concreta.

Para esta entrega se usó asistencia de GenAI (Copilot SDK en VS Code) para revisar la estructura,
proponer escenarios Gherkin/step definitions y completar casos de pruebas del framework. El contenido
se limitó a contratos y operaciones visibles en el código. Los escenarios no afirman disponer de
endpoints de sesión ni de capacidades de cuenta no observadas.

## Prompt de referencia

> Actúa como un ingeniero QA Automation Senior. Analiza el siguiente componente del framework y
> genera pruebas unitarias exhaustivas utilizando el framework de testing existente. Identifica
> casos positivos, negativos, valores límite, excepciones y dependencias externas. Utiliza mocks
> cuando corresponda. No inventes métodos ni comportamientos. Las pruebas deben validar el
> comportamiento real del componente y contribuir a la estabilidad de la lógica central del
> framework. Explica cada escenario y proporciona los casos de prueba con sus respectivas
> aserciones.

## Revisión y validación

Los escenarios añadidos se cotejaron con `BoardService`, `RequestManager` y el servidor mock; los
casos de Singleton/errores se verifican con Jest y el paso BDD debe ejecutarse con `npm run test:bdd`
frente al mock local. Ajv valida la forma de datasets; `npm run datasets:validate` y Jest verifican
su esquema e IDs. La generación no sustituye revisión humana ni resultados observados.

No se declara que las pruebas generadas hayan pasado hasta que el comando se ejecute; la evidencia
real queda registrada en la matriz. Los datasets históricos requieren completar su procedencia
original si se necesita una trazabilidad de auditoría.

**aqui va una imagen del proceso**

Reemplazar este marcador solo cuando se disponga de una captura verdadera del prompt/procedimiento
en la herramienta GenAI y de la revisión de los resultados.
