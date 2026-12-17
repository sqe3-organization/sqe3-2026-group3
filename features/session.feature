Feature: Stateless API access
  API requests use the configured token and do not depend on a browser login session.

  Scenario: The token-authenticated identity request works without session setup
    Given the valid API token is configured
    When the client requests the current user without creating a session
    Then the API responds with HTTP 200
    And the response contains the authenticated user
