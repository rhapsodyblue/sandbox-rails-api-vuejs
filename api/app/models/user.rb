# Someone who signed in with Keycloak. Created on their first API call
# (`from_token`); the role is managed here (`users:grant_admin`), not in Keycloak.
class User < ApplicationRecord
  enum :role, { user: "user", admin: "admin" }, default: :user, validate: true

  has_many :tasks, foreign_key: :owner_id, inverse_of: :owner, dependent: :restrict_with_exception

  validates :issuer, :subject, :username, presence: true

  # The user a verified token belongs to, created on first sight. The username
  # follows Keycloak's (preferred_username) when it changes there.
  def self.from_token(payload)
    user = create_or_find_by!(issuer: payload.fetch("iss"), subject: payload.fetch("sub")) do |new_user|
      new_user.username = payload.fetch("preferred_username")
    end
    user.update!(username: payload.fetch("preferred_username")) if user.username != payload["preferred_username"]
    user
  end
end
