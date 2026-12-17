Feature: API token authentication
  The monday.com API authenticates requests with an API token in the Authorization header.

  Scenario: A valid token can read the authenticated identity
    Given the valid API token is configured
    When the client requests the current user
    Then the API responds with HTTP 200
    And the response contains the authenticated user

  Scenario: An invalid token is rejected
    Given an invalid API token is selected
    When the client requests the current user
    Then the API responds with HTTP 401
    And the response reports an authentication error
