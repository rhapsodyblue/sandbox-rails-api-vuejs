require "rails_helper"
require "pundit/rspec"

RSpec.describe TaskPolicy do
  subject { described_class }

  let(:owner) { create(:user) }
  let(:other) { create(:user) }
  let(:admin) { create(:user, :admin) }
  let(:task) { create(:task, owner:) }

  permissions :index?, :create? do
    it "allows everyone signed in" do
      expect(subject).to permit(other, Task)
    end
  end

  permissions :show?, :update?, :destroy? do
    it "allows the owner" do
      expect(subject).to permit(owner, task)
    end

    it "denies others" do
      expect(subject).not_to permit(other, task)
    end

    it "allows admins" do
      expect(subject).to permit(admin, task)
    end
  end

  describe TaskPolicy::Scope do
    let!(:own) { create(:task, owner:) }
    let!(:others) { create(:task, owner: other) }

    it "is the user's own tasks" do
      expect(described_class.new(owner, Task).resolve).to contain_exactly(own)
    end

    it "is every task for an admin" do
      expect(described_class.new(admin, Task).resolve).to contain_exactly(own, others)
    end
  end
end
