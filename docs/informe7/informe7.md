# Informe 7: Pruebas de carga, análisis comparativo e integración continua

## 1. Introducción

Este informe documenta la integración de pruebas de desempeño al framework existente de automatización
de API GraphQL. El proyecto utiliza Node.js, TypeScript, Jest, Cucumber, Axios y Ajv. Las cargas
ejecutadas se realizaron exclusivamente contra el servidor mock local incluido en el repositorio.

No se ejecutaron solicitudes contra monday.com ni otros servicios externos. Los datos presentados
son métricas reales obtenidas con Artillery 2.0.34.

## 2. Objetivos

- Implementar escenarios controlados de carga con Artillery.
- Obtener métricas de latencia, RPS y respuestas por código HTTP.
- Analizar el significado del estado HTTP 429 sin provocarlo deliberadamente.
- Integrar las pruebas de desempeño sin reemplazar Jest/Cucumber.
- Distinguir defectos confirmados de mejoras del framework.

## 3. Arquitectura del framework

El transporte principal se concentra en `RequestManager`; Jest ejecuta pruebas API y unitarias,
Cucumber verifica escenarios BDD, Winston genera logs y Jest produce reportes JSON, JUnit y HTML.
Artillery complementa estas herramientas mediante pruebas de carga locales.

```text
Framework
├── Pruebas funcionales
│   ├── Jest API
│   ├── Jest unitarias
│   └── Cucumber BDD
├── Pruebas de desempeño
│   └── Artillery sobre el mock local
└── Reportes
    ├── Jest/JUnit/HTML/JSON
    ├── logs Winston
    └── Artillery JSON
```

## 4. Actividad 1: Pruebas de carga y HTTP 429

### 4.1. Herramienta seleccionada

Artillery se añadió como dependencia de desarrollo. La versión instalada fue 2.0.34. El mock local
está disponible en `http://127.0.0.1:4000` y expone una operación GraphQL de solo lectura `me`.

Los escenarios son independientes y usan 5, 10, 25, 50 y 100 usuarios virtuales. Cada usuario ejecutó
una solicitud POST a `/` con el encabezado `Authorization: mock-token`.

Comandos:

```bash
npm run test:performance:low
npm run test:performance:moderate
npm run test:performance:medium
npm run test:performance:high
npm run test:performance:stress
npm run test:performance
```

`npm run test:performance` inicia el mock, ejecuta los cinco escenarios y detiene el proceso.

### 4.2. Evidencia de configuración

**aqui va una imagen**

Ejecute:

```bash
cd monday-api-automation
sed -n '1,160p' performance/scenarios/low-load.yml
npx artillery --version
```

### 4.3. Evidencia de carga baja

**aqui va una imagen**

```bash
npm run test:performance:low
npx artillery report performance/reports/low-load.json --output performance/reports/low-load.html
```

Nota: la versión 2.0.34 informa que `artillery report` está obsoleta. Para conservar evidencia verificable,
el archivo JSON generado por `--output` es la fuente primaria.

### 4.4. Evidencia de carga moderada

**aqui va una imagen**

```bash
npm run test:performance:moderate
```

### 4.5. Evidencia de carga alta

**aqui va una imagen**

```bash
npm run test:performance:high
```

### 4.6. Evidencia de resultados

**aqui va una imagen**

```bash
node -e "const fs=require('fs'); for (const n of ['low-load','moderate-load','medium-load','high-load','stress-test']) { const r=JSON.parse(fs.readFileSync('performance/reports/'+n+'.json')); console.log(n, r.aggregate); }"
```

### 4.7. HTTP 429 — Too Many Requests

El estado HTTP 429 indica que el servidor recibió demasiadas solicitudes respecto de una política de
limitación. Es un control de disponibilidad y abuso, no una falla accidental de una solicitud.

**Rate limiting** aplica contadores por una clave durante una ventana temporal. La clave puede ser IP,
usuario, API key o una combinación. Los límites pueden utilizar ventanas fijas o móviles y pueden
estar distribuidos por proxy, CDN y API gateway.

`Retry-After` puede indicar el tiempo en segundos o una fecha a partir de la cual la solicitud puede
reintentarse. También pueden existir encabezados de cuota adicionales, dependiendo del proveedor.

En Artillery, HTTP 429 aparece como `http.codes.429` y `http.responses`, y puede presentarse en
`http.response_time.4xx`. Debe distinguirse de 401/403 (identidad/permisos), 400 (solicitud inválida),
500/503 (servicio) y errores de conexión. El mock local no implementó ni respondió 429 durante las
ejecuciones; por tanto, no se afirma que exista rate limiting en monday.com ni en la implementación.

Ejemplos documentados por proveedores:

- GitHub REST API publica límites por usuario, aplicación y recursos específicos.
- Stripe documenta límites adaptativos y recomendados para reintentos con espera.
- Cloudflare puede aplicar reglas de WAF/rate limiting por fuente y condiciones.
- AWS API Gateway permite throttling por método, cuenta y stage según configuración.

Referencias:

- [MDN HTTP 429](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429)
- [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110)
- [GitHub REST Rate Limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)
- [Stripe Rate Limits](https://docs.stripe.com/rate-limits)
- [Cloudflare Rate Limiting](https://developers.cloudflare.com/waf/rate-limiting-rules/)
- [AWS API Gateway](https://docs.aws.amazon.com/apigateway/)

### 4.8. Evidencia de 429, si se observa

**aqui va una imagen**

No se obtuvo HTTP 429. Comando sugerido únicamente contra un entorno autorizado que implemente
rate limiting:

```bash
npx artillery run performance/scenarios/high-load.yml --output performance/reports/429-check.json
```

No se deben ejecutar cargas de denegación contra servicios sin autorización.

## 5. Actividad 2: Comparación de resultados

### 5.1. Métricas reales

| Métrica | Carga baja | Carga moderada | Carga media | Carga alta |
|---|---:|---:|---:|---:|
| Usuarios virtuales | 5 | 10 | 25 | 50 |
| Solicitudes ejecutadas | 5 | 10 | 25 | 50 |
| Solicitudes exitosas (HTTP 200) | 5 | 10 | 25 | 50 |
| Solicitudes fallidas | 0 | 0 | 0 | 0 |
| Tiempo promedio (ms) | 0.8 | 0.5 | 0.3 | 0.5 |
| p50 (ms) | 1 | 0 | 0 | 0 |
| p95 (ms) | 1 | 1 | 1 | 1 |
| p99 (ms) | 1 | 1 | 1 | 1 |
| RPS | 1 | 1 | 3 | 5 |
| Tasa de errores | 0% | 0% | 0% | 0% |

El escenario extremo controlado obtuvo 100 usuarios, 100 respuestas HTTP 200, promedio 0.4 ms,
p50 0 ms, p95/p99 1 ms y RPS 11.

### 5.2. Latencia y percentiles

El endpoint fue el único probado: `POST /`, operación GraphQL `me`. No hubo degradación significativa
entre 5 y 100 usuarios en el mock local. p50 muestra la mediana; p95 y p99 muestran latencias de las
5% y 1% solicitudes más lentas. Son más informativos que el promedio para detectar cola de latencia.

No se identifica un cuello de botella en estas ejecuciones. La baja variación es coherente con el
servidor mock en proceso local y no predice el comportamiento de monday.com.

### 5.3. Comparación con otros equipos

| Métrica | Nuestro equipo | Equipo 2 | Equipo 3 | Equipo 4 |
|---|---|---|---|---|
| Endpoint evaluado | POST / — me | Pendiente | Pendiente | Pendiente |
| Usuarios virtuales | 5/10/25/50/100 | Pendiente | Pendiente | Pendiente |
| Solicitudes | 5/10/25/50/100 | Pendiente | Pendiente | Pendiente |
| Tiempo promedio | Ver tabla 5.1 | Pendiente | Pendiente | Pendiente |
| p95 | Ver tabla 5.1 | Pendiente | Pendiente | Pendiente |
| RPS | Ver tabla 5.1 | Pendiente | Pendiente | Pendiente |
| Tasa de errores | 0% | Pendiente | Pendiente | Pendiente |

Una comparación válida requiere el mismo endpoint, método, volumen, duración, red, infraestructura,
versión del mock/API y configuración. Los datos de otros equipos no estaban disponibles.

### 5.4. Aplicación local frente a nube

| Característica | Aplicación local | Aplicación en la nube |
|---|---|---|
| Infraestructura | Servidor mock Node.js local | No probado |
| Latencia | 0.3–0.8 ms promedio | No disponible |
| CPU | Recursos del equipo local | No disponible |
| Memoria | Recursos del equipo local | No disponible |
| Tiempo de respuesta | Métricas reales del mock | No disponible |
| Escalabilidad | No representa despliegue real | Requiere entorno autorizado |
| Disponibilidad | Depende del proceso local | Requiere datos del servicio |

Las diferencias no deben atribuirse automáticamente a la implementación. Se requieren credenciales
autorizadas y un entorno remoto equivalente para comparar red, CPU, memoria, base de datos y escala.
Los pasos reproducibles para ejecutar esta comparación se describen en
[Guía para ejecutar pruebas en la nube](../aplicacion_nube.md).

### 5.5. Conclusiones

- Mejor rendimiento observado: carga media y extrema en el mock, con promedio 0.3–0.4 ms.
- Peor rendimiento observado: carga baja, 0.8 ms; la diferencia no es material.
- Endpoint evaluado: único endpoint probado, sin degradación detectable.
- Mejoras posibles: agregar medición por endpoint, ejecutar duraciones más representativas y añadir
  indicadores de CPU/memoria antes de evaluar un despliegue real.
- Limitación principal: el mock no sustituye monday.com ni prueba infraestructura distribuida.

## 6. Actividad 3: Integración con el framework

Jest permite mocking, solicitudes concurrentes limitadas por test runner y reportes HTML/JUnit/JSON,
pero no fue diseñado como herramienta principal de carga. Cucumber aporta BDD y no reemplaza la
medición distribuida. Artillery añade fases de carga, VUs, RPS y histogramas.

Responsabilidades:

- Jest/Cucumber: contratos funcionales, autenticación, validación y regresión.
- Artillery: carga controlada y latencia en ambiente autorizado.
- Winston/Jest: reportes funcionales y logs.
- Artillery JSON: métricas de desempeño.

Las dos categorías reutilizan `BASE_URL`, `API_TOKEN`, el mock local y los mismos reportes por
carpeta. El pipeline puede ejecutar pruebas funcionales contra el mock y Artillery solo si se añade
un job con ambiente local y límites bajos.

Ejemplo conceptual de CI:

```yaml
- npm ci
- npm run test:integration
- node mock/server.js &
- npm run test:performance
- upload-artifact performance/reports
```

No se modificó el pipeline real para cargas de Artillery: en CI, una prueba de carga debe estar
explícitamente aprobada y contener límites seguros.

## 7. Actividad 4: mejoras y documentación final

### 7.1. Mejoras implementadas

| Mejora | Problema identificado | Solución implementada | Evidencia |
|---|---|---|---|
| Integración Artillery | El framework no medía carga | Dependencia, cinco escenarios y scripts npm | `performance/`, `package.json` |
| Ejecución reproducible | Manual y acoplada a terminal | Script `test-performance.ts` inicia y detiene el mock | `scripts/test-performance.ts` |
| Reportes de carga | No existían métricas persistentes | JSON por escenario y documentación de HTML | `performance/reports/*.json` |
| Evidencias académicas | Faltaba consolidación | Informe 7 y veredicto creados | `docs/informe7/`, `docs/veredicto/` |

### 7.2. Flujo profesional de implementación

```mermaid
flowchart LR
    A[Analizar arquitectura] --> B[Identificar endpoint seguro]
    B --> C[Configurar Artillery]
    C --> D[Crear 5 niveles de carga]
    D --> E[Ejecutar contra mock local]
    E --> F[Guardar reportes JSON]
    F --> G[Comparar métricas]
    G --> H[Documentar resultados]
    H --> I[Crear veredicto]

    J[No ejecutar] -.-> K[monday.com sin autorización]
    J -.-> L[Cargas destructivas]
```

El flujo separa la medición técnica de la afirmación académica: toda métrica reportada proviene de
una ejecución real y las cargas externas no autorizadas quedan fuera del alcance.

### 7.3. Arquitectura objetivo de mejora

```mermaid
graph TB
    subgraph Desarrollo["Entorno de desarrollo"]
        DEV[Desarrollador]
        CLI["npm run validate"]
        PERF["npm run test:performance"]
    end

    subgraph Framework["Framework actual"]
        JEST[Jest funcional y unitario]
        CUC[Cucumber BDD]
        ART[Artillery]
        LOG[Winston y reportes]
    end

    subgraph Resultados["Resultados persistentes"]
        JR[Reportes Jest]
        AR[Reportes JSON Artillery]
        DOC[Informe y veredicto]
    end

    subgraph Mock["Servicio controlado"]
        API[Mock Node.js]
    end

    DEV --> CLI
    DEV --> PERF
    CLI --> JEST
    CLI --> CUC
    PERF --> ART
    JEST --> LOG
    CUC --> LOG
    ART --> API
    LOG --> JR
    ART --> AR
    JR --> DOC
    AR --> DOC
```

### 7.4. Métricas consolidadas de las mejoras

| Indicador | Resultado observado | Interpretación |
|---|---:|---|
| Escenarios implementados | 5 | Baja, moderada, media, alta y extrema |
| Solicitudes en los cinco niveles | 190 | Total real acumulado registrado en Artillery |
| Solicitudes HTTP 200 | 190 | Todas las solicitudes incluidas en la comparación principal |
| Tasa de éxito | 100% | No se encontraron errores HTTP en el conjunto comparado |
| Usuarios máximos probados | 100 | Carga extrema controlada |
| p95 máximo observado | 1 ms | Sin degradación relevante en el mock |
| p99 máximo observado | 1 ms | Cola de latencia estable |

Los valores de solicitudes y éxito corresponden a las ejecuciones válidas realizadas contra el mock.
Las respuestas deben interpretarse como evidencia del mock local, no como capacidad de monday.com.

```mermaid
xychart-beta
    title "Usuarios virtuales por nivel de carga"
    x-axis ["Baja", "Moderada", "Media", "Alta", "Extrema"]
    y-axis "Usuarios" 0 --> 100
    bar [5, 10, 25, 50, 100]
```

```mermaid
xychart-beta
    title "Solicitudes HTTP 200 por nivel"
    x-axis ["Baja", "Moderada", "Media", "Alta", "Extrema"]
    y-axis "Solicitudes" 0 --> 100
    bar [5, 10, 25, 50, 100]
```

### 7.5. Impacto y estado de las mejoras

```mermaid
pie title Estado de mejoras de la actividad
    "Implementadas" : 4
    "Propuestas pendientes" : 4
```

| Mejora propuesta | Estado | Dependencia técnica | Prioridad |
|---|---|---|---|
| Alerta de regresión de latencia en CI | Pendiente | Umbrales aprobados por el equipo | Alta |
| Comparación local frente a nube | Pendiente | Entorno remoto equivalente | Alta |
| Carga contra monday.com | Pendiente | Autorización y credencial de pruebas | Media |
| Reporte HTML automático | Pendiente | Herramienta compatible con Artillery 2.x | Media |

La tabla distingue explícitamente mejoras implementadas de mejoras propuestas. Las propuestas no se
presentan como realizadas y requieren intervención técnica o autorización manual.

### 7.6. Calidad del resultado

- La mejora es reproducible mediante `npm run test:performance`.
- Los archivos JSON sirven como fuente auditable para métricas.
- La integración no reemplaza Jest ni Cucumber.
- El mock se inicia y detiene automáticamente mediante `scripts/test-performance.ts`.
- No se introdujo una nueva arquitectura ni se modificó el transporte funcional existente.
- No se confirmó ningún bug de API ni se registró HTTP 429 real.

## 8. Métricas obtenidas

Las tablas reales están en la sección 5.1. Los archivos fuente se encuentran en
`performance/reports/`; no se registraron resultados simulados.

## 9. Evidencias

Los marcadores “aqui va una imagen” indican imágenes que el usuario debe generar manualmente.
Los archivos JSON constituyen evidencia reproducible sin interpretar una captura como dato.

## 10. Defectos identificados

No se confirmó ningún bug de API. Esta conclusión se separa de fallos de configuración y mejoras
del framework en `docs/veredicto/veredicto.md`.

## 11. Limitaciones

- Solo se probó el mock local.
- No se observaron 429 reales.
- No hay resultados de otros equipos.
- No se probó una aplicación remota.
- Artillery report está obsoleto en la versión instalada.
- Los resultados pueden variar según la carga del equipo local.

## 12. Conclusiones generales

Artillery quedó integrado sin sustituir Jest/Cucumber. Los cinco escenarios ejecutaron 190 solicitudes
reales contra el mock y todas respondieron HTTP 200. No se observaron fallos ni degradación significativa.
HTTP 429 se explicó y documentó sin afirmar una limitación no comprobada. El resultado confirma la
viabilidad técnica del mock y deja para revisión manual las cargas remotas, la comparación entre equipos
y la evidencia visual.

## 13. Referencias

- Artillery documentation: https://www.artillery.io/docs
- MDN 429: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429
- RFC 9110: https://www.rfc-editor.org/rfc/rfc9110
- GitHub REST rate limits: https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api
- Stripe rate limits: https://docs.stripe.com/rate-limits
- Cloudflare rate limiting: https://developers.cloudflare.com/waf/rate-limiting-rules/
- AWS API Gateway: https://docs.aws.amazon.com/apigateway/
- Jest documentation: https://jestjs.io/docs/getting-started
- Cucumber.js documentation: https://github.com/cucumber/cucumber-js
