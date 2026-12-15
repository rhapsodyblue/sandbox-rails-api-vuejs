module Tasks
  # Reads a task request body (JSON) the way the other API sandboxes do
  # (sandbox-go-nuxtjs: internal/task/input.go):
  #
  # - Not JSON at all: MalformedJSON (400 "Malformed JSON in request body").
  # - JSON that is not an object: one issue with an empty path, "Expected an object".
  # - Wrong types are issues ("Title must be a string"); keys outside the
  #   contract (priority, ...) are ignored.
  # - Absent and null are different: on update, `description: null` clears the
  #   description, while an absent key leaves it alone.
  #
  # Rails' `params` cannot tell these apart, so the raw body is parsed here.
  # Field rules (required, lengths) stay in the Task model; Params only checks
  # what the model cannot see (types, and the exact status values).
  class Params
    MalformedJSON = Class.new(StandardError)

    Issue = Data.define(:path, :message)

    STATUS_VALUES = Task.statuses.values.freeze
    STATUS_MESSAGE = "Status must be one of #{STATUS_VALUES.join(', ')}".freeze

    # attributes: the fields sent with a valid type, for the model (a required
    # field that was not sent is nil). issues: the type issues.
    attr_reader :attributes, :issues

    def self.for_create(body) = new(body, fields: %w[title description], nullable: [], required: %w[title])
    def self.for_update(body) = new(body, fields: %w[title description status], nullable: %w[description], required: [])

    def initialize(body, fields:, nullable:, required:)
      @attributes = {}
      @issues = []
      object = parse_object(body)
      return unless object

      fields.each do |field|
        if object.key?(field)
          read(field, object[field], nullable: nullable.include?(field))
        elsif required.include?(field)
          # Reported by the model's presence validation ("Title is required").
          @attributes[field] = nil
        end
      end
    end

    private
      def parse_object(body)
        value = JSON.parse(body)
        return value if value.is_a?(Hash)

        @issues << Issue.new(path: "", message: "Expected an object")
        nil
      rescue JSON::ParserError
        raise MalformedJSON
      end

      def read(field, value, nullable:)
        if value.nil? && nullable
          @attributes[field] = nil
        elsif !value.is_a?(String)
          @issues << Issue.new(path: field, message: type_message(field))
        elsif field == "status" && !STATUS_VALUES.include?(value)
          @issues << Issue.new(path: field, message: STATUS_MESSAGE)
        else
          @attributes[field] = value
        end
      end

      def type_message(field)
        field == "status" ? STATUS_MESSAGE : "#{field.capitalize} must be a string"
      end
  end
end
