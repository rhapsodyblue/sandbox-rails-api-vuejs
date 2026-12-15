require "rails_helper"

RSpec.describe User do
  let(:payload) do
    { "iss" => "http://localhost:8181/realms/task-app", "sub" => "subject-1", "preferred_username" => "alice" }
  end

  describe ".from_token" do
    it "creates the user on first sight, as a regular user" do
      user = described_class.from_token(payload)

      expect(user).to have_attributes(issuer: payload["iss"], subject: "subject-1", username: "alice")
      expect(user).to be_user
    end

    it "finds the same user again by issuer and subject, following a renamed username" do
      first = described_class.from_token(payload)
      again = described_class.from_token(payload.merge("preferred_username" => "alice2"))

      expect(again).to eq(first)
      expect(again.reload.username).to eq("alice2")
    end

    it "tells apart the same subject from another issuer" do
      first = described_class.from_token(payload)

      expect(described_class.from_token(payload.merge("iss" => "http://elsewhere"))).not_to eq(first)
    end
  end

  it "only accepts the user and admin roles, in the database too" do
    user = create(:user)

    expect { user.update_columns(role: "owner") }.to raise_error(ActiveRecord::StatementInvalid, /check constraint/)
  end
end
