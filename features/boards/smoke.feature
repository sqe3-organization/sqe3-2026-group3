# language: es
@smoke @boards
Característica: Pruebas de humo (Smoke) para Boards API
  Como equipo de QA automatizado
  Quiero validar rápidamente que los endpoints críticos de Boards responden
  Para detectar fallos graves antes de ejecutar la regresión completa

  Antecedentes:
    Dado que el token de autenticación es válido
    Y el ambiente de pruebas está configurado

  @AUTH-001
  Escenario: Autenticación exitosa con token válido
    Cuando se consulta la información del usuario actual (me)
    Entonces la respuesta HTTP es 200
    Y el cuerpo contiene el id del usuario
    Y no existen errores GraphQL

  @TC-BOARDS-011
  Escenario: Lectura de boards existentes
    Cuando se listan los boards del workspace
    Entonces la respuesta HTTP es 200
    Y se retorna al menos un board o una lista vacía válida
    Y el esquema de respuesta es válido

  @TC-BOARDS-012
  Escenario: Creación rápida de board de prueba
    Cuando se crea un board con nombre único de automatización
    Entonces la respuesta HTTP es 200
    Y se retorna el id del board creado
    Y el board puede ser eliminado en la limpieza
