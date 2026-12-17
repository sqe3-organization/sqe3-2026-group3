# Guía para ejecutar la comparación local frente a la aplicación en la nube

## 1. Objetivo

Esta guía explica cómo obtener métricas reales de monday.com para completar la tabla de
**Aplicación local frente a nube** del informe.

No se deben ejecutar cargas contra monday.com, Azure u otro proveedor hasta confirmar por escrito:

- El entorno aceptado.
- El límite máximo de usuarios virtuales.
- El volumen diario permitido.
- El propietario de la cuenta o API.
- La ventana de mantenimiento.
- Qué datos de prueba pueden crear o consultar.

No se debe usar el mock para afirmar métricas de infraestructura de la nube.

## 2. Comparación que debe mantenerse

Ejecutar exactamente las mismas pruebas bajo las mismas condiciones:

| Condición | Local | Nube |
|---|---|---|
| Endpoint | `POST /` | `POST https://api.monday.com/v2` |
| Operación | Consulta `me` | Misma consulta `me` |
| Método | POST | POST |
| Usuarios | 5, 10, 25, 50 | Los mismos niveles autorizados |
| Duración | Misma duración por fase | Misma duración por fase |
| Red | Registrar red local | Registrar ubicación y proveedor |
| Momento | Hora registrada | Hora registrada |
| Aplicación | Mock Node.js | monday.com |
| Datos | Usuario mock | Cuenta de pruebas |

No comparar el mock y monday.com si no se ejecutan los mismos niveles y repeticiones.

## 3. Flujo recomendado

```mermaid
flowchart LR
    A[Confirmar autorización] --> B[Crear token de pruebas]
    B --> C[Configurar variables locales]
    C --> D[Ejecutar carga mínima]
    D --> E[Revisar 429 y 401]
    E --> F[Ejecutar niveles autorizados]
    F --> G[Guardar JSON por entorno]
    G --> H[Comparar métricas]
```

## 4. Preparación del token

En monday.com:

1. Iniciar sesión con una cuenta de pruebas.
2. Crear o solicitar un token personal/API con permisos mínimos.
3. Confirmar que puede ejecutar únicamente la consulta `me`.
4. No compartir el token en Markdown, capturas, logs o archivos versionados.
5. Revocar el token al finalizar.

El token solo debe almacenarse en `.env`, variables de ejecución o secretos de CI.

Ejemplo de configuración local:

```bash
# NO ejecutar con valores ficticios contra la API real
TEST_ENV=qa
BASE_URL=https://api.monday.com/v2
API_TOKEN=valor_secreto_en_entorno_local
API_VERSION=2025-04
TIMEOUT_MS=20000
DELAY_MS=4000
```

Comando para cargar variables sin imprimirlas:

```bash
set -a
source .env
set +a
```

Nunca use `echo` o `cat` sobre `.env` durante una presentación o captura.

## 5. Adaptar el entorno sin modificar resultados funcionales

Los escenarios usan `{{ $env.BASE_URL }}` y `{{ $env.API_TOKEN }}`. Para la nube se debe reemplazar
el valor de entorno solamente:

```bash
export BASE_URL=https://api.monday.com/v2
export API_TOKEN='token_real_guardado_en_secreto'
```

No cambie el query ni el método para obtener una métrica favorable.

## 6. Lista segura de ejecución

Antes de la primera ejecución:

1. Solicitar autorización.
2. Definir una cuenta de pruebas.
3. Comenzar con 5 usuarios.
4. Usar una ejecución breve.
5. Detener si aparece 429 sostenido.
6. Esperar el tiempo indicado por `Retry-After`, si existe.
7. Revisar que las respuestas sean válidas.
8. Repetir solo dentro del límite autorizado.

Ejemplo para carga baja desde Linux/macOS:

```bash
BASE_URL=https://api.monday.com/v2 \
API_TOKEN="$API_TOKEN" \
npx artillery run performance/scenarios/low-load.yml \
  --output performance/reports/nube-low-load.json
```

Para carga moderada, media y alta:

```bash
BASE_URL=https://api.monday.com/v2 API_TOKEN="$API_TOKEN" \
  npx artillery run performance/scenarios/moderate-load.yml \
  --output performance/reports/nube-moderate-load.json

BASE_URL=https://api.monday.com/v2 API_TOKEN="$API_TOKEN" \
  npx artillery run performance/scenarios/medium-load.yml \
  --output performance/reports/nube-medium-load.json

BASE_URL=https://api.monday.com/v2 API_TOKEN="$API_TOKEN" \
  npx artillery run performance/scenarios/high-load.yml \
  --output performance/reports/nube-high-load.json
```

Ejecutar niveles superiores únicamente si el propietario de la API aprobó explícitamente la carga.

## 7. Datos que deben registrarse

Para cada ejecución, registrar manualmente:

| Dato | Valor |
|---|---|
| Fecha y hora | |
| Zona horaria | |
| Ciudad/país de origen | |
| Tipo de red | |
| Sistema operativo | |
| Ubicación de ejecución | |
| Versión de Node.js | |
| Versión de Artillery | |
| Endpoint completo | |
| Usuarios virtuales | |
| Duración real | |
| RPS observado | |
| Código HTTP 200 | |
| Código HTTP 429 | |
| Código HTTP 401/403 | |
| Errores de conexión | |
| CPU promedio y pico | |
| Memoria promedio y pico | |

Comandos útiles para registrar el entorno local:

```bash
uname -a
node --version
npx artillery --version
date
```

La captura de CPU y memoria puede realizarse con herramientas del sistema operativo. No inventar
estos valores si no se recopilan.

## 8. Interpretar los resultados

Extracción básica del JSON:

```bash
node - <<'NODE'
const fs = require('fs');
for (const name of [
  'nube-low-load',
  'nube-moderate-load',
  'nube-medium-load',
  'nube-high-load'
]) {
  const path = `performance/reports/${name}.json`;
  if (!fs.existsSync(path)) continue;
  const report = JSON.parse(fs.readFileSync(path, 'utf8'));
  const counters = report.aggregate.counters;
  const latency = report.aggregate.summaries['http.response_time'];
  console.log({
    name,
    users: counters['vusers.created'],
    requests: counters['http.requests'],
    success: counters['http.codes.200'] || 0,
    http429: counters['http.codes.429'] || 0,
    http401: counters['http.codes.401'] || 0,
    http403: counters['http.codes.403'] || 0,
    mean: latency?.mean,
    p50: latency?.p50,
    p95: latency?.p95,
    p99: latency?.p99,
    rps: report.aggregate.rates?.['http.request_rate']
  });
}
NODE
```

## 9. Completar la tabla del informe

Actualizar la tabla del punto 5.4 con valores reales:

| Característica | Aplicación local | Aplicación en la nube |
|---|---|---|
| Infraestructura | Servidor mock Node.js local | Resultado real del entorno de monday.com |
| Latencia | Valores reales del JSON local | Media y percentiles reales de la nube |
| CPU | Valor medido local | Valor medido o indicado por la plataforma |
| Memoria | Valor medido local | Valor medido o indicado por la plataforma |
| Tiempo de respuesta | Tabla 5.1 | Tabla nueva basada en JSON `nube-*` |
| Escalabilidad | No representativa | Conclusión basada en niveles autorizados |
| Disponibilidad | Disponibilidad del proceso local | Resultado observado durante la ventana aprobada |

Para considerar la comparación válida:

- Las solicitudes se repitieron el mismo número de veces.
- Los niveles coinciden.
- El endpoint y método coinciden.
- La duración fue equivalente.
- Las pruebas ocurrieron en condiciones documentadas.
- Los resultados excluyen fallos de autenticación e infraestructura.
- No se atribuyó automáticamente una diferencia de latencia a mala implementación.

## 10. Evidencias requeridas

Registrar, sin exponer secretos:

```bash
# No imprimir el token ni el valor de API_TOKEN
npx artillery --version
uname -a
date
```

Capturas sugeridas:

```text
aqui va una imagen
Captura de autorización y alcance aprobado.
```

```text
aqui va una imagen
Captura de la ejecución de carga baja contra el entorno en la nube.
```

```text
aqui va una imagen
Captura del resumen JSON con latencia, RPS y códigos HTTP.
```

## 11. Criterios de no aprobación

No continuar ni completar la comparación si ocurre:

- `401` o `403` por el token o permisos.
- `429` sostenido.
- `ECONNREFUSED`, DNS o timeout general.
- Respuesta incompleta o no reproducible.
- Variación anormal causada por la red del evaluador.
- Falta de autorización escrita.
- Datos de CPU o memoria no medibles.

En esos casos, registrar la limitación y mantener la celda como “No disponible”. No clasificar
el problema como bug de monday.com sin evidencia funcional reproducible.
