class Task < ApplicationRecord
  TITLE_MAX_LENGTH = 200
  DESCRIPTION_MAX_LENGTH = 2000

  belongs_to :owner, class_name: "User", inverse_of: :tasks

  # Values are stored as upper-case strings, matching the other sandboxes.
  # The API accepts only these values (Tasks::Params checks them first): the
  # enum would also accept the lower-case keys.
  enum :status, { todo: "TODO", in_progress: "IN_PROGRESS", done: "DONE" }, default: :todo, validate: true
  # Not editable through the API yet; kept for parity with the other sandboxes.
  enum :priority, { low: "LOW", medium: "MEDIUM", high: "HIGH" }, default: :medium, prefix: true, validate: true

  # Leading and trailing whitespace, Unicode included (like Go's strings.TrimSpace).
  normalizes :title, with: ->(title) { title.gsub(/\A[[:space:]]+|[[:space:]]+\z/, "") }

  # Messages come from config/locales/en.yml; they are the API contract's texts.
  validates :title, presence: true, length: { maximum: TITLE_MAX_LENGTH }
  validates :description, length: { maximum: DESCRIPTION_MAX_LENGTH }

  scope :newest_first, -> { order(created_at: :desc) }
end
