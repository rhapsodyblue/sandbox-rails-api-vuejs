# The signed-in user of the current request (set by Authentication).
class Current < ActiveSupport::CurrentAttributes
  attribute :user
end
