module Api
  # Task CRUD (openapi/openapi.yaml). Every failure is JSON: 400 with issues
  # for invalid bodies, 404 "Task not found" for unknown or malformed IDs.
  class TasksController < ApplicationController
    UUID = /\A\h{8}-\h{4}-\h{4}-\h{4}-\h{12}\z/

    rescue_from ActiveRecord::RecordNotFound, with: :task_not_found

    def index
      render json: Task.newest_first.map { |task| TaskSerializer.call(task) }
    end

    def show
      render json: TaskSerializer.call(find_task)
    end

    def create
      task = Task.new
      return unless assign_valid(task, Tasks::Params.for_create(request_body))

      task.save!
      render json: TaskSerializer.call(task), status: :created
    end

    # The body is validated before the task is looked up, so an invalid body
    # gets 400 even for an unknown ID (like the other API sandboxes).
    def update
      params = Tasks::Params.for_update(request_body)
      return unless assign_valid(Task.new, params)

      task = find_task
      task.update!(params.attributes)
      render json: TaskSerializer.call(task)
    end

    def destroy
      find_task.destroy!
      head :no_content
    end

    private
      # Path parameters only: `params` would also parse the request body.
      def find_task
        id = request.path_parameters[:id].to_s
        raise ActiveRecord::RecordNotFound unless UUID.match?(id)

        Task.find(id)
      end

      # Assigns the sent fields to `task` and validates them, rendering 400
      # with every issue (type issues from Params, rule issues from the model)
      # in the contract's field order. Returns whether they are valid.
      def assign_valid(task, params)
        task.assign_attributes(params.attributes)
        task.validate
        issues = params.issues + params.attributes.keys.filter_map do |field|
          error = task.errors.where(field.to_sym).first
          Tasks::Params::Issue.new(path: field, message: error.message) if error
        end
        return true if issues.empty?

        order = %w[title description status]
        render_issues(issues.sort_by.with_index { |issue, index| [ order.index(issue.path) || -1, index ] })
        false
      end

      def task_not_found
        render_error :not_found, "Task not found"
      end
  end
end
