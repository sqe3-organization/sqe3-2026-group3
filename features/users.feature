Feature: Authenticated user query
  Consumers can retrieve the identity associated with the configured API token.

  Scenario: The current user has identity fields
    Given the valid API token is configured
    When the client requests the current user
    Then the response contains a non-empty user ID
    And the response contains the user's name and email
