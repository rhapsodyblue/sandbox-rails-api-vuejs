# Request specs check requests and responses against the API contract with
# `assert_request_schema_confirm` / `assert_response_schema_confirm` /
# `assert_schema_conform(status)` (committee-rails).
RSpec.configure do |config|
  config.include Committee::Rails::Test::Methods, type: :request

  config.add_setting :committee_options
  config.committee_options = {
    schema_path: Rails.root.join("../openapi/openapi.yaml").to_s,
    strict_reference_validation: true,
    # Response bodies are parsed as JSON, and a 204 has none.
    parse_response_by_content_type: true,
    # The contract's servers.url is /api.
    prefix: "/api"
  }
end
