# Where access tokens come from (Keycloak, the task-app realm). Compose sets
# these for the api service; the defaults are the same values, for the test
# service and the console.
Rails.application.configure do
  # The token's `iss`: the browser-facing URL (Keycloak's --hostname).
  config.x.keycloak.issuer = ENV.fetch("KEYCLOAK_ISSUER", "http://localhost:8181/realms/task-app")
  # The signing keys, fetched over the Compose network.
  config.x.keycloak.jwks_url = ENV.fetch("KEYCLOAK_JWKS_URL", "http://keycloak:8080/realms/task-app/protocol/openid-connect/certs")
  # The token's `aud` must include this API.
  config.x.keycloak.audience = ENV.fetch("KEYCLOAK_AUDIENCE", "task-api")
end
