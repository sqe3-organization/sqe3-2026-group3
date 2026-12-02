Feature: Private boards
  A valid API token can create and inspect a private board when the account permits it.

  Scenario: Create and read a private board
    Given the valid API token is configured
    And a unique private board name is prepared
    When the client creates a private board
    Then the board is returned as private
    And the private board can be read by its ID
