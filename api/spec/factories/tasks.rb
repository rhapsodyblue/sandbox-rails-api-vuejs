FactoryBot.define do
  factory :task do
    sequence(:title) { |n| "Task #{n}" }
    owner factory: :user
  end
end
