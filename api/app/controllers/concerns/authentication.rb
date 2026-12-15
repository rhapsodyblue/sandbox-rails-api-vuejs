# Requires a valid Keycloak access token (`Authorization: Bearer <token>`) on
# every action, and sets Current.user. The API keeps no session and sets no
# cookies, so it needs no CSRF protection. Actions open to anyone call
# `allow_unauthenticated_access`.
module Authentication
  extend ActiveSupport::Concern

  included do
    before_action :authenticate
    rescue_from AccessToken::Invalid, with: :invalid_token
    rescue_from AccessToken::Unavailable, with: :identity_provider_unavailable
  end

  class_methods do
    def allow_unauthenticated_access(**options)
      skip_before_action :authenticate, **options
    end
  end

  private
    def authenticate
      token = request.authorization.to_s[/\ABearer\s+(\S+)\z/i, 1]
      return unauthorized("Bearer access token required") unless token

      Current.user = User.from_token(AccessToken.verify(token))
    end

    def invalid_token
      unauthorized("Invalid or expired access token", error: "invalid_token")
    end

    # RFC 6750: a 401 names the scheme, and an `error` when a token was sent.
    def unauthorized(message, error: nil)
      response.headers["WWW-Authenticate"] = [ "Bearer", (%(error="#{error}") if error) ].compact.join(" ")
      render_error :unauthorized, message
    end

    def identity_provider_unavailable(exception)
      Rails.logger.warn("JWKS fetch failed: #{exception.message}")
      render_error :service_unavailable, "Identity provider is temporarily unavailable"
    end
end
