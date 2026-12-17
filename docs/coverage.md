# Cobertura

La cobertura se genera con Istanbul/Jest y contiene statements, branches, functions y lines. El
comando de referencia es:

```bash
npm run test:unit:coverage
```

El umbral configurado es 80% de statements, functions y lines del conjunto incluido; además,
`src/core/` y `src/config/` requieren 80% en las cuatro métricas. Se incluyen configuración,
RequestManager, logger y generación de reportes. El alcance es intencional: no se cuentan servicios
de dominio ni pruebas que solo se ejecutan contra API externa como cobertura unitaria.

Los archivos se generan en `coverage/` (HTML, LCOV/JSON según Jest y summary en terminal); la
carpeta se ignora en Git y CI puede publicarla como artefacto. Los números reales de la ejecución
actual deben copiarse a la matriz desde la salida del comando, no inferirse de un pase anterior.

**aqui va una imagen del proceso**

Agregar una captura de `coverage/index.html` o del resumen de cuatro métricas de Jest. No se declara
captura disponible si no fue tomada.
