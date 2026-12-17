@regression @boards @create
Feature: Board Creation
  As an automation engineer
  I want to verify board creation with different configurations
  To ensure the stability of the create_board endpoint

  Background:
    Given the authentication token is valid
    And the RequestManager is initialized as a Singleton

  @TC-BOARDS-001
  Scenario: Create a public board with a valid name
    When the create_board mutation is sent with name "AT - Public Board"
    Then the HTTP response is 200
    And the board is created with kind "public"
    And it is registered in the BoardTracker for cleanup

  @TC-BOARDS-002
  Scenario: Create a private board (if the account allows it)
    Given the CAP_PRIVATE_BOARDS capability is enabled
    When a board is created with kind "private"
    Then the HTTP response is 200 or a controlled permissions error is received

  @dataset
  Scenario Outline: Create boards from a names dataset
    When a board is created using the dataset "boards.create.names.json"
    Then each case produces a valid board or an expected error
    Examples:
      | name                | expected |
      | AT - Short name     | success  |
      | AT - Very long name | success  |
