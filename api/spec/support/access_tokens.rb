# Access tokens for request specs, signed with a test RSA key whose public half
# the API gets in place of Keycloak's JWKS (AccessToken::KeySet.fetch_json is
# stubbed), like sandbox-bun-hono-react-router's local JWKS.
module AccessTokens
  KEY = JWT::JWK.new(OpenSSL::PKey::RSA.generate(2048), { kid: "test-key", use: "sig", alg: "RS256" })

  # A signed token for `user` (its issuer and subject), with `claims` overriding
  # or adding claims, signed with `key` (another JWK to forge one).
  def token_for(user, key: KEY, algorithm: "RS256", **claims)
    payload = {
      iss: user.issuer, sub: user.subject, aud: Rails.configuration.x.keycloak.audience,
      preferred_username: user.username, iat: Time.current.to_i, exp: 5.minutes.from_now.to_i
    }.merge(claims).compact
    JWT.encode(payload, key.signing_key, algorithm, kid: key[:kid])
  end

  # Sends `Authorization: Bearer <token>` with every request of the example.
  def sign_in_as(user)
    @authorization = "Bearer #{token_for(user)}"
  end

  def sign_out
    @authorization = nil
  end

  # The request methods add the Authorization header of `sign_in_as`.
  %i[get post put patch delete].each do |method|
    define_method(method) do |path, **options|
      headers = (options[:headers] || {}).to_h
      headers = { "Authorization" => @authorization }.merge(headers) if @authorization
      super(path, **options, headers:)
    end
  end
end

RSpec.configure do |config|
  config.include AccessTokens, type: :request

  config.before(type: :request) do
    AccessToken::KeySet.reset!
    allow(AccessToken::KeySet).to receive(:fetch_json).and_return({ "keys" => [ AccessTokens::KEY.export ] })
  end
end
