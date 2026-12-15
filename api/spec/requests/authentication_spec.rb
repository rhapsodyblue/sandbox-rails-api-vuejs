require "rails_helper"

RSpec.describe "Authentication" do
  include ActiveSupport::Testing::TimeHelpers

  let(:user) { create(:user, username: "alice") }

  def get_tasks_with(token)
    get "/api/tasks", headers: { "Authorization" => "Bearer #{token}" }
  end

  def expect_invalid_token
    expect(response).to have_http_status(:unauthorized)
    expect(json).to eq("error" => "Invalid or expired access token")
    expect(response.headers["WWW-Authenticate"]).to eq('Bearer error="invalid_token"')
  end

  it "requires a bearer token" do
    get "/api/tasks"

    expect(response).to have_http_status(:unauthorized)
    assert_response_schema_confirm(401)
    expect(json).to eq("error" => "Bearer access token required")
    expect(response.headers["WWW-Authenticate"]).to eq("Bearer")

    get "/api/tasks", headers: { "Authorization" => "Basic YWxpY2U6YWxpY2U=" }
    expect(response).to have_http_status(:unauthorized)
  end

  it "accepts a valid token" do
    get_tasks_with(token_for(user))

    expect(response).to have_http_status(:ok)
  end

  {
    "a token signed with another key" => -> { token_for(user, key: JWT::JWK.new(OpenSSL::PKey::RSA.generate(2048), { kid: "test-key" })) },
    "another issuer" => -> { token_for(user, iss: "http://localhost:9999/realms/task-app") },
    "another audience" => -> { token_for(user, aud: "account") },
    "an expired token" => -> { token_for(user, exp: 1.minute.ago.to_i) },
    "a token not valid yet" => -> { token_for(user, nbf: 1.minute.from_now.to_i) },
    "a token without a subject" => -> { token_for(user, sub: nil) },
    "a token without a username" => -> { token_for(user, preferred_username: nil) },
    "an HS256 token" => -> { JWT.encode({ iss: user.issuer, sub: user.subject, aud: "task-api", exp: 5.minutes.from_now.to_i }, "secret", "HS256") },
    "an unsigned token (alg: none)" => -> { JWT.encode({ iss: user.issuer, sub: user.subject, aud: "task-api", exp: 5.minutes.from_now.to_i }, nil, "none") },
    "garbage" => -> { "not.a.jwt" }
  }.each do |description, token|
    it "rejects #{description}" do
      get_tasks_with(instance_exec(&token))

      expect_invalid_token
    end
  end

  it "fetches the keys again for an unknown key id (Keycloak rotated its keys), at most every 10 seconds" do
    rotated = JWT::JWK.new(OpenSSL::PKey::RSA.generate(2048), { kid: "rotated", use: "sig", alg: "RS256" })
    get_tasks_with(token_for(user))
    expect(AccessToken::KeySet).to have_received(:fetch_json).once

    allow(AccessToken::KeySet).to receive(:fetch_json).and_return({ "keys" => [ AccessTokens::KEY.export, rotated.export ] })
    travel 11.seconds do
      get_tasks_with(token_for(user, key: rotated))
      expect(response).to have_http_status(:ok)

      unknown = JWT::JWK.new(OpenSSL::PKey::RSA.generate(2048), { kid: "unknown" })
      get_tasks_with(token_for(user, key: unknown))
      expect_invalid_token
    end
    # The first fetch and the one for "rotated"; "unknown" came within 10 seconds of it.
    expect(AccessToken::KeySet).to have_received(:fetch_json).twice
  end

  it "answers 503 when Keycloak's keys cannot be fetched" do
    allow(AccessToken::KeySet).to receive(:fetch_json).and_raise(AccessToken::Unavailable, "Errno::ECONNREFUSED")

    get_tasks_with(token_for(user))

    expect(response).to have_http_status(:service_unavailable)
    assert_response_schema_confirm(503)
    expect(json).to eq("error" => "Identity provider is temporarily unavailable")
  end

  it "creates the user on the first request" do
    claims = { iss: Rails.configuration.x.keycloak.issuer, sub: "new-subject", username: "carol" }
    newcomer = User.new(issuer: claims[:iss], subject: claims[:sub], username: claims[:username])

    expect { get_tasks_with(token_for(newcomer)) }.to change(User, :count).by(1)
    expect(User.last).to have_attributes(subject: "new-subject", username: "carol", role: "user")
  end

  it "leaves the health check and unknown routes open" do
    get "/api/health"
    expect(response).to have_http_status(:ok)

    get "/api/unknown"
    expect(response).to have_http_status(:not_found)
  end

  describe "GET /api/me" do
    it "is the signed-in user and whether they are an admin" do
      sign_in_as(user)
      get "/api/me"

      assert_schema_conform(200)
      expect(json).to eq("username" => "alice", "admin" => false)

      user.admin!
      get "/api/me"
      expect(json).to eq("username" => "alice", "admin" => true)
    end
  end
end
