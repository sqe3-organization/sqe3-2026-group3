# Pruebas de desempeño con Artillery

Los escenarios realizan una consulta GraphQL de solo lectura (`me`) contra el servidor mock local.
No se ejecutan cargas contra monday.com ni otros servicios externos.

## Ejecución

Inicie el mock local:

```bash
npm run mock
```

En otra terminal, desde `monday-api-automation/`:

```bash
npm run test:performance:low
npm run test:performance:moderate
npm run test:performance:medium
npm run test:performance:high
npm run test:performance:stress
```

Los resultados JSON se generan en `performance/reports/`.

## Reporte HTML

Después de una ejecución real:

```bash
npx artillery report performance/reports/low-load.json --output performance/reports/low-load.html
```

Repita el comando cambiando el nombre del escenario.
