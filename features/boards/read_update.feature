# language: es
@regression @boards @read @update
Característica: Lectura y actualización de Boards
  Como QA
  Quiero validar operaciones de consulta y modificación
  Para mantener la integridad de los datos en monday.com

  @TC-BOARDS-020
  Escenario: Listar boards con paginación básica
    Cuando se solicitan los boards con limit
    Entonces se retorna un array de boards
    Y cada board tiene id y name

  @TC-BOARDS-030
  Escenario: Actualizar board existente
    Dado un board creado en precondición
    Cuando se envía update_board con nuevo nombre
    Entonces el nombre se actualiza
    Y se puede verificar con una query posterior
