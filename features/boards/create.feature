# language: es
@regression @boards @create
Característica: Creación de Boards
  Como automatizador
  Quiero verificar la creación de boards con diferentes configuraciones
  Para asegurar la estabilidad del endpoint create_board

  Antecedentes:
    Dado que el token de autenticación es válido
    Y el RequestManager está inicializado como Singleton

  @TC-BOARDS-001
  Escenario: Crear board público con nombre válido
    Cuando se envía la mutación create_board con nombre "AT - Public Board"
    Entonces la respuesta HTTP es 200
    Y el board se crea con kind "public"
    Y se registra en el BoardTracker para limpieza

  @TC-BOARDS-002
  Escenario: Crear board privado (si la cuenta lo permite)
    Dado que la capacidad CAP_PRIVATE_BOARDS está habilitada
    Cuando se crea un board con kind "private"
    Entonces la respuesta HTTP es 200
    O se recibe un error de permisos controlado

  @dataset
  Esquema del escenario: Crear boards desde dataset de nombres
    Cuando se crea un board usando el dataset "boards.create.names.json"
    Entonces cada caso produce un board válido o un error esperado
    Ejemplos:
      | name                  | expected |
      | AT - Nombre corto     | success  |
      | AT - Nombre muy largo | success  |
