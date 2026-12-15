# Who may do what with tasks: everyone signed in lists and creates their own;
# a task is shown, changed, and deleted by its owner or an admin. Admins see
# every task. Others' tasks are hidden (404), not forbidden.
class TaskPolicy < ApplicationPolicy
  def index? = true
  def create? = true

  def show? = owner_or_admin?
  def update? = owner_or_admin?
  def destroy? = owner_or_admin?

  # The tasks the user can see: their own, or all of them for an admin.
  class Scope < ApplicationPolicy::Scope
    def resolve
      user.admin? ? scope.all : scope.where(owner: user)
    end
  end

  private
    def owner_or_admin?
      user.admin? || record.owner_id == user.id
    end
end
