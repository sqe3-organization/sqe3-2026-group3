@regression @boards @read @update
Feature: Board read and update
  As a QA engineer
  I want to validate query and modification operations
  So that data integrity is maintained in monday.com

  @TC-BOARDS-020
  Scenario: List boards with basic pagination
    When boards are requested with a limit
    Then an array of boards is returned
    And each board has an id and a name

  @TC-BOARDS-030
  Scenario: Update an existing board
    Given a board created as a precondition
    When update_board is sent with a new name
    Then the name is updated
    And it can be verified with a subsequent query
