# language: es
@regression @boards
Característica: Suite de regresión completa de Boards
  Como equipo de desarrollo continuo
  Quiero ejecutar la regresión de lectura, actualización, archivo y flujo e2e
  Para garantizar que los cambios no rompen funcionalidades existentes

  Antecedentes:
    Dado que el marco de automatización está configurado
    Y el logger está activo con convenciones del equipo
    Y los reportes se generarán al finalizar

  @read
  Escenario: Lectura y validación de esquema de board
    Cuando se consulta un board existente por id
    Entonces el esquema JSON es validado con Ajv
    Y los tiempos de respuesta se registran

  @update
  Escenario: Actualización de nombre de board
    Dado un board creado previamente
    Cuando se actualiza el nombre del board
    Entonces el cambio se refleja en la consulta posterior
    Y se genera log de la operación

  @e2e
  Escenario: Flujo de extremo a extremo (crear -> leer -> actualizar -> archivar)
    Cuando se ejecuta el flujo completo de lifecycle de un board
    Entonces todas las operaciones responden 200 o error controlado
    Y el board se limpia al finalizar
    Y las estadísticas del RequestManager se actualizan

  @coverage
  Escenario: Cobertura de casos negativos
    Cuando se envían tokens inválidos o datos malformados
    Entonces se reciben errores GraphQL o HTTP esperados
    Y se registran en el reporte de logs
