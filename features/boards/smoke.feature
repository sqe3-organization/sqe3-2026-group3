@smoke @boards
Feature: Smoke tests for the Boards API
  As an automated QA team
  I want to quickly validate that critical Boards endpoints respond
  So that serious failures are caught before the full regression

  Background:
    Given the authentication token is valid
    And the test environment is configured

  @AUTH-001
  Scenario: Successful authentication with a valid token
    When the current user information is queried
    Then the HTTP response is 200
    And the body contains the user id
    And there are no GraphQL errors

  @TC-BOARDS-011
  Scenario: Read existing boards
    When the workspace boards are listed
    Then the HTTP response is 200
    And at least one board or a valid empty list is returned
    And the response schema is valid

  @TC-BOARDS-012
  Scenario: Quick creation of a test board
    When a board is created with a unique automation name
    Then the HTTP response is 200
    And the id of the created board is returned
    And the board can be deleted during cleanup