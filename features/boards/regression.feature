@regression @boards
Feature: Full Boards regression suite
  As a continuous development team
  I want to run read, update, archive and e2e regression
  So that changes don't break existing functionality

  Background:
    Given the automation framework is configured
    And the logger is active with team conventions
    And reports will be generated at the end

  @read
  Scenario: Board read and schema validation
    When an existing board is queried by id
    Then the JSON schema is validated with Ajv
    And response times are recorded

  @update
  Scenario: Board name update
    Given a previously created board
    When the board name is updated
    Then the change is reflected in the subsequent query
    And an operation log is generated

  @e2e
  Scenario: End-to-end flow (create -> read -> update -> archive)
    When the full board lifecycle flow is executed
    Then all operations respond 200 or a controlled error
    And the board is cleaned up at the end
    And the RequestManager statistics are updated

  @coverage
  Scenario: Negative case coverage
    When invalid tokens or malformed data are sent
    Then the expected GraphQL or HTTP errors are received
    And they are recorded in the log report