# The same sample tasks as the other sandboxes. They are created one second
# apart in this order, so the newest-first list shows them reversed. Tasks
# whose title already exists are skipped, so seeding twice adds nothing.
SAMPLES = [
  { title: "Set up CI pipeline", description: nil, status: "DONE" },
  { title: "Review pull requests", description: "Check the open PRs before the weekly sync.", status: "TODO" },
  { title: "Prepare project proposal", description: "Outline goals, scope, and timeline.", status: "IN_PROGRESS" }
].freeze

start = Time.current - SAMPLES.size.seconds
SAMPLES.each_with_index do |sample, index|
  Task.find_or_create_by!(title: sample[:title]) do |task|
    task.description = sample[:description]
    task.status = sample[:status]
    task.created_at = task.updated_at = start + index.seconds
  end
end
