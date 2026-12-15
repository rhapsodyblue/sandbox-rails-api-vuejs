require "rails_helper"

# Who sees and changes which tasks (TaskPolicy), through the API.
RSpec.describe "Authorization" do
  include ActiveSupport::Testing::TimeHelpers

  let(:alice) { create(:user, username: "alice") }
  let(:bob) { create(:user, username: "bob") }
  let!(:alices_task) { create(:task, owner: alice, title: "Alice's task") }
  let!(:bobs_task) { create(:task, owner: bob, title: "Bob's task") }

  def expect_task_not_found
    expect(response).to have_http_status(:not_found)
    expect(json).to eq("error" => "Task not found")
  end

  context "as a regular user" do
    before { sign_in_as(alice) }

    it "lists only their own tasks" do
      get "/api/tasks"

      expect(json.pluck("title")).to eq([ "Alice's task" ])
    end

    it "makes them the owner of the tasks they create" do
      post_json "/api/tasks", { title: "New" }

      expect(response).to have_http_status(:created)
      expect(Task.find(json["id"]).owner).to eq(alice)
    end

    it "hides others' tasks as not found, and leaves them unchanged" do
      path = "/api/tasks/#{bobs_task.id}"

      get path
      expect_task_not_found

      put_json path, { title: "Taken" }
      expect_task_not_found

      delete path
      expect_task_not_found

      expect(bobs_task.reload.title).to eq("Bob's task")
    end

    it "validates the body before looking up the task, as for unknown IDs" do
      put_json "/api/tasks/#{bobs_task.id}", { title: "" }

      expect(response).to have_http_status(:bad_request)
    end
  end

  context "as an admin" do
    before do
      alice.admin!
      sign_in_as(alice)
    end

    it "lists, changes, and deletes every task" do
      get "/api/tasks"
      expect(json.pluck("title")).to contain_exactly("Alice's task", "Bob's task")

      put_json "/api/tasks/#{bobs_task.id}", { status: "DONE" }
      expect(response).to have_http_status(:ok)
      expect(bobs_task.reload.owner).to eq(bob)

      delete "/api/tasks/#{bobs_task.id}"
      expect(response).to have_http_status(:no_content)
    end
  end

  it "applies a role change on the next request (the role is read from the database)" do
    sign_in_as(bob)
    get "/api/tasks"
    expect(json.size).to eq(1)

    bob.admin!
    get "/api/tasks"
    expect(json.size).to eq(2)
  end
end
