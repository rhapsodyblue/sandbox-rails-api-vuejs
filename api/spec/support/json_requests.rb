# Helpers for request specs that send raw JSON bodies (Tasks::Params reads the
# raw body, so specs exercise exactly what a client sends).
module JsonRequests
  JSON_HEADERS = { "CONTENT_TYPE" => "application/json", "ACCEPT" => "application/json" }.freeze

  def post_json(path, body)
    post path, params: encode(body), headers: JSON_HEADERS
  end

  def put_json(path, body)
    put path, params: encode(body), headers: JSON_HEADERS
  end

  def json
    response.parsed_body
  end

  private
    def encode(body) = body.is_a?(String) ? body : body.to_json
end

RSpec.configure do |config|
  config.include JsonRequests, type: :request
end
