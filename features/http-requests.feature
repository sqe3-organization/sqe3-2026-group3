Feature: Centralized GraphQL HTTP requests
  All requests pass through the shared RequestManager and are measured by operation.

  Scenario: A GraphQL request returns JSON and updates request statistics
    Given the valid API token is configured
    When the client requests the current user as operation "bdd_me"
    Then the response content type is JSON
    And operation "bdd_me" is recorded once
