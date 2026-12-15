# Base of every API controller: authentication (a Keycloak access token on
# every action unless allowed otherwise), authorization helpers (Pundit), and
# JSON errors in the contract's shape (openapi/openapi.yaml), whatever goes wrong.
class ApplicationController < ActionController::API
  # Request bodies are read by Tasks::Params, not wrapped into `params`.
  wrap_parameters false

  # The largest request body accepted (413 above it), as in the other API sandboxes.
  MAX_BODY_BYTES = 1.megabyte

  BodyTooLarge = Class.new(StandardError)

  # Registered first so the specific handlers below take precedence.
  rescue_from StandardError, with: :internal_server_error
  rescue_from Tasks::Params::MalformedJSON, ActionDispatch::Http::Parameters::ParseError, with: :malformed_json
  rescue_from BodyTooLarge, with: :body_too_large

  # After the handlers above, so their own handlers take precedence.
  include Authentication
  include Pundit::Authorization

  # Unknown routes answer 404 whether or not a token was sent.
  allow_unauthenticated_access only: :route_not_found

  # Unknown routes (config/routes.rb sends them here).
  def route_not_found
    render_error :not_found, "Not Found"
  end

  private
    # The user policies are checked for (Pundit).
    def pundit_user = Current.user

    def render_error(status, message)
      render json: { error: message }, status:
    end

    def render_issues(issues)
      render json: {
        error: "Request validation failed",
        issues: issues.map { |issue| { path: issue.path, message: issue.message } }
      }, status: :bad_request
    end

    # The raw body, refusing more than MAX_BODY_BYTES. A body without
    # Content-Length (chunked) is read up to one byte past the limit.
    def request_body
      raise BodyTooLarge if request.content_length.to_i > MAX_BODY_BYTES

      body = request.body.read(MAX_BODY_BYTES + 1).to_s
      request.body.rewind
      raise BodyTooLarge if body.bytesize > MAX_BODY_BYTES

      body
    end

    def malformed_json
      render_error :bad_request, "Malformed JSON in request body"
    end

    def body_too_large
      render_error :payload_too_large, "Request body too large"
    end

    # Never send the exception's message: it may contain data or secrets.
    def internal_server_error(exception)
      Rails.logger.error("#{exception.class} in #{self.class}##{action_name}")
      Rails.logger.error(exception.full_message(highlight: false)) if Rails.env.local?
      render_error :internal_server_error, "Internal Server Error"
    end
end
