require "net/http"

# Verifies a Keycloak access token (a JWT) and returns its payload: RS256 only,
# signed with a key from the realm's JWKS, from the configured issuer, for this
# API (`aud`), not expired or not yet valid, with a subject and a username.
module AccessToken
  # The token is missing, malformed, forged, expired, or not for this API (401).
  Invalid = Class.new(StandardError)
  # Keycloak's keys could not be fetched (503).
  Unavailable = Class.new(StandardError)

  REQUIRED_CLAIMS = %w[exp sub preferred_username].freeze

  module_function

  def verify(token)
    config = Rails.configuration.x.keycloak
    payload, = JWT.decode(
      token, nil, true,
      algorithms: [ "RS256" ],
      jwks: KeySet.loader,
      iss: config.issuer, verify_iss: true,
      aud: config.audience, verify_aud: true,
      required_claims: REQUIRED_CLAIMS
    )
    raise Invalid, "empty subject" if payload["sub"].blank? || payload["preferred_username"].blank?

    payload
  rescue JWT::DecodeError => error
    raise Invalid, error.message
  end

  # The realm's signing keys, cached in memory. A token signed with a key the
  # cache does not know (Keycloak rotated its keys) makes one fetch, at most
  # every REFETCH_INTERVAL, so forged `kid`s cannot hammer Keycloak.
  module KeySet
    REFETCH_INTERVAL = 10.seconds
    TIMEOUT = 3 # seconds, for opening the connection and for reading

    @mutex = Mutex.new
    @keys = nil
    @fetched_at = nil

    class << self
      # For JWT.decode's `jwks:` option, which calls it again with
      # `kid_not_found: true` when no cached key matches.
      def loader
        ->(options) { options[:kid_not_found] ? refetch : keys }
      end

      def keys
        @mutex.synchronize { @keys ||= fetch_now }
      end

      def refetch
        @mutex.synchronize do
          @keys = fetch_now if @fetched_at.nil? || @fetched_at < REFETCH_INTERVAL.ago
          @keys
        end
      end

      # Forgets the cached keys (tests).
      def reset!
        @mutex.synchronize { @keys = @fetched_at = nil }
      end

      # The JWKS document as a Hash. Specs stub this instead of calling Keycloak.
      def fetch_json
        uri = URI(Rails.configuration.x.keycloak.jwks_url)
        response = Net::HTTP.start(uri.host, uri.port, use_ssl: uri.scheme == "https",
                                   open_timeout: TIMEOUT, read_timeout: TIMEOUT) { |http| http.get(uri.request_uri) }
        raise Unavailable, "JWKS responded #{response.code}" unless response.is_a?(Net::HTTPSuccess)

        JSON.parse(response.body)
      rescue SystemCallError, IOError, Timeout::Error, SocketError, OpenSSL::SSL::SSLError, JSON::ParserError => error
        raise Unavailable, error.class.name
      end

      private
        def fetch_now
          set = JWT::JWK::Set.new(fetch_json)
          set.filter! { |key| key[:use] != "enc" }
          @fetched_at = Time.current
          set
        rescue JWT::JWKError => error
          raise Unavailable, error.class.name
        end
    end
  end
end
