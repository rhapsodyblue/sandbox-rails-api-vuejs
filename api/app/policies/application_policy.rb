# Base of the Pundit policies: everything is denied unless a policy allows it.
# `user` is the signed-in user (ApplicationController#pundit_user), never nil:
# Authentication runs before any policy.
class ApplicationPolicy
  attr_reader :user, :record

  def initialize(user, record)
    @user = user
    @record = record
  end

  def index? = false
  def show? = false
  def create? = false
  def update? = false
  def destroy? = false

  class Scope
    def initialize(user, scope)
      @user = user
      @scope = scope
    end

    def resolve
      raise NoMethodError, "You must define #resolve in #{self.class}"
    end

    private
      attr_reader :user, :scope
  end
end
