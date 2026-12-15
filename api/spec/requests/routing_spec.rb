require "rails_helper"

RSpec.describe "Routing and headers" do
  it "returns a JSON 404 for unknown routes and methods" do
    [ [ :get, "/api/unknown" ], [ :post, "/api/health" ], [ :patch, "/api/tasks/#{SecureRandom.uuid}" ], [ :get, "/" ] ].each do |method, path|
      send(method, path)

      expect(response).to have_http_status(:not_found), "#{method} #{path}"
      expect(json).to eq("error" => "Not Found")
    end
  end

  it "sends the security headers" do
    [ "/api/tasks", "/api/unknown" ].each do |path|
      get path

      expect(response.headers).to include(
        "x-content-type-options" => "nosniff",
        "x-frame-options" => "DENY",
        "referrer-policy" => "no-referrer",
        "content-security-policy" => "default-src 'none'; frame-ancestors 'none'"
      )
    end
  end
end
