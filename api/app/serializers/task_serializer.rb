# The only place that turns a task into JSON (the Task schema of
# openapi/openapi.yaml): camelCase keys, upper-case enum values, and ISO 8601
# timestamps in UTC with milliseconds, like the other API sandboxes.
module TaskSerializer
  module_function

  def call(task)
    {
      id: task.id,
      title: task.title,
      description: task.description,
      status: Task.statuses.fetch(task.status),
      priority: Task.priorities.fetch(task.priority),
      dueDate: timestamp(task.due_date),
      createdAt: timestamp(task.created_at),
      updatedAt: timestamp(task.updated_at)
    }
  end

  def timestamp(time)
    time&.utc&.iso8601(3)
  end
end
