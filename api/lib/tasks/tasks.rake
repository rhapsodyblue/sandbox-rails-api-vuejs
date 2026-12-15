namespace :tasks do
  # The same sample tasks as the other sandboxes, created one second apart in
  # this order, so the newest-first list shows them reversed.
  SAMPLE_TASKS = [
    { title: "Set up CI pipeline", description: nil, status: "DONE" },
    { title: "Review pull requests", description: "Check the open PRs before the weekly sync.", status: "TODO" },
    { title: "Prepare project proposal", description: "Outline goals, scope, and timeline.", status: "IN_PROGRESS" }
  ].freeze

  desc "Add the sample tasks for a user: tasks:seed[alice]. They must have signed in once. Titles they already have are skipped."
  task :seed, [ :username ] => :environment do |_task, args|
    username = args[:username].presence or abort "Give a username, e.g. tasks:seed[alice]"
    user = User.find_by(username:) or abort "No user named #{username}. They must sign in to the app once first."

    start = Time.current - SAMPLE_TASKS.size.seconds
    created = SAMPLE_TASKS.each_with_index.count do |sample, index|
      next false if user.tasks.exists?(title: sample[:title])

      user.tasks.create!(**sample, created_at: start + index.seconds, updated_at: start + index.seconds)
    end
    puts "Added #{created} sample task(s) for #{user.username}."
  end
end
