require "rails_helper"

# The task endpoints, checked against openapi/openapi.yaml with committee. The
# cases follow sandbox-go-nuxtjs's handler tests, so the APIs behave the same.
#
# Specs that send invalid bodies check only the response against the contract
# (`assert_response_schema_confirm`): the request breaks it on purpose.
RSpec.describe "Tasks API" do
  include ActiveSupport::Testing::TimeHelpers

  let(:missing_id) { "00000000-0000-4000-8000-000000000000" }
  let(:user) { create(:user) }

  before { sign_in_as(user) }

  def issue(path, message) = { "path" => path, "message" => message }

  def create_task(title, **body)
    post_json "/api/tasks", { title:, **body }
    expect(response).to have_http_status(:created)
    json
  end

  describe "POST /api/tasks" do
    it "returns 201 with the full task shape" do
      post_json "/api/tasks", { title: "  Write docs  ", description: "First draft" }

      expect(response).to have_http_status(:created)
      assert_schema_conform(201)
      expect(json.keys).to match_array(%w[id title description status priority dueDate createdAt updatedAt])
      expect(json).to include(
        "title" => "Write docs", "description" => "First draft",
        "status" => "TODO", "priority" => "MEDIUM", "dueDate" => nil
      )
      expect(json["id"]).to match(/\A\h{8}-\h{4}-\h{4}-\h{4}-\h{12}\z/)
      expect(json["createdAt"]).to match(/\A\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z\z/)
      expect(json["updatedAt"]).to eq(json["createdAt"])
    end

    it "stores no description when none is sent and ignores fields outside the contract" do
      post_json "/api/tasks", { title: "A", status: "DONE", priority: "HIGH" }

      expect(response).to have_http_status(:created)
      expect(json).to include("description" => nil, "status" => "TODO", "priority" => "MEDIUM")
    end

    it "keeps the description as sent" do
      expect(create_task("A", description: " as is ")["description"]).to eq(" as is ")
    end

    it "accepts 200-character titles and 2000-character descriptions in multibyte characters" do
      task = create_task(" #{'あ' * 200} ", description: "あ" * 2000)

      expect(task["title"]).to eq("あ" * 200)
    end

    it "rejects invalid bodies with every issue and stores nothing" do
      post_json "/api/tasks", { title: " ", description: "x" * 2001 }

      expect(response).to have_http_status(:bad_request)
      assert_response_schema_confirm(400)
      expect(json).to eq(
        "error" => "Request validation failed",
        "issues" => [
          issue("title", "Title is required"),
          issue("description", "Description must be 2000 characters or fewer")
        ]
      )
      expect(Task.count).to eq(0)
    end

    it "reports missing, wrongly typed, and too long titles" do
      {
        {} => "Title is required",
        { title: 1 } => "Title must be a string",
        { title: nil } => "Title must be a string",
        { title: "a" * 201 } => "Title must be 200 characters or fewer"
      }.each do |body, message|
        post_json "/api/tasks", body

        expect(response).to have_http_status(:bad_request)
        expect(json["issues"]).to eq([ issue("title", message) ])
      end
    end

    it "does not accept a null description on create" do
      post_json "/api/tasks", { description: nil }

      expect(json["issues"]).to eq([
        issue("title", "Title is required"),
        issue("description", "Description must be a string")
      ])
    end

    it "requires a JSON object" do
      [ "[]", '"x"', "null", "1" ].each do |body|
        post_json "/api/tasks", body

        expect(response).to have_http_status(:bad_request)
        expect(json).to eq("error" => "Request validation failed", "issues" => [ issue("", "Expected an object") ])
      end
    end
  end

  describe "malformed JSON" do
    it "returns 400 on create and update" do
      task = create_task("A")

      [ "", '{"title":', '{"title":"A"} trailing' ].each do |body|
        post_json "/api/tasks", body
        expect(response).to have_http_status(:bad_request)
        expect(json).to eq("error" => "Malformed JSON in request body")

        put_json "/api/tasks/#{task['id']}", body
        expect(response).to have_http_status(:bad_request)
        expect(json).to eq("error" => "Malformed JSON in request body")
      end
    end
  end

  it "returns 413 for bodies over 1 MiB" do
    post_json "/api/tasks", %({"title":"A","description":"#{'x' * 1.megabyte}"})

    expect(response).to have_http_status(:content_too_large)
    assert_response_schema_confirm(413)
    expect(json).to eq("error" => "Request body too large")
  end

  describe "GET /api/tasks" do
    it "returns an empty list" do
      get "/api/tasks"

      expect(response).to have_http_status(:ok)
      expect(json).to eq([])
    end

    it "lists the tasks newest first" do
      %w[First Second Third].each_with_index do |title, index|
        create(:task, title:, owner: user, created_at: (3 - index).minutes.ago)
      end

      get "/api/tasks"

      assert_schema_conform(200)
      expect(json.pluck("title")).to eq(%w[Third Second First])
    end
  end

  describe "GET /api/tasks/:id" do
    it "returns the task" do
      task = create_task("Find me")

      get "/api/tasks/#{task['id']}"

      assert_schema_conform(200)
      expect(json).to eq(task)
    end

    it "returns 404 for unknown and malformed IDs" do
      [ missing_id, "not-a-uuid" ].each do |id|
        get "/api/tasks/#{id}"

        expect(response).to have_http_status(:not_found)
        assert_schema_conform(404)
        expect(json).to eq("error" => "Task not found")
      end
    end
  end

  describe "PUT /api/tasks/:id" do
    it "changes only the given fields" do
      created = create_task("Original", description: "Keep me")
      path = "/api/tasks/#{created['id']}"

      travel 1.second do
        put_json path, { status: "IN_PROGRESS" }
      end

      assert_schema_conform(200)
      expect(json).to include("title" => "Original", "description" => "Keep me", "status" => "IN_PROGRESS")
      expect(json["createdAt"]).to eq(created["createdAt"])
      expect(json["updatedAt"]).not_to eq(created["updatedAt"])

      put_json path, { title: "  Renamed ", description: nil }

      expect(json).to include("title" => "Renamed", "description" => nil, "status" => "IN_PROGRESS")
      updated = json

      get path
      expect(json).to eq(updated)

      # An empty body changes nothing, not even updatedAt.
      put_json path, {}
      expect(response).to have_http_status(:ok)
      expect(json).to eq(updated)
    end

    it "validates the body before looking up the task" do
      created = create_task("A")
      path = "/api/tasks/#{created['id']}"

      put_json path, { title: "", status: "ARCHIVED" }

      expect(response).to have_http_status(:bad_request)
      assert_response_schema_confirm(400)
      expect(json).to eq(
        "error" => "Request validation failed",
        "issues" => [
          issue("title", "Title is required"),
          issue("status", "Status must be one of TODO, IN_PROGRESS, DONE")
        ]
      )
      get path
      expect(json).to eq(created)

      put_json "/api/tasks/#{missing_id}", { title: 1 }
      expect(response).to have_http_status(:bad_request)
    end

    it "reports every wrongly typed field" do
      created = create_task("A")

      put_json "/api/tasks/#{created['id']}", { title: nil, description: 1, status: "todo" }

      expect(json["issues"]).to eq([
        issue("title", "Title must be a string"),
        issue("description", "Description must be a string"),
        issue("status", "Status must be one of TODO, IN_PROGRESS, DONE")
      ])

      put_json "/api/tasks/#{created['id']}", { status: nil }
      expect(json["issues"]).to eq([ issue("status", "Status must be one of TODO, IN_PROGRESS, DONE") ])
    end

    it "returns 404 for unknown and malformed IDs" do
      [ missing_id, "not-a-uuid" ].each do |id|
        [ { title: "B" }, {} ].each do |body|
          put_json "/api/tasks/#{id}", body

          expect(response).to have_http_status(:not_found)
          expect(json).to eq("error" => "Task not found")
        end
      end
    end
  end

  describe "DELETE /api/tasks/:id" do
    it "returns 204, then 404" do
      created = create_task("Remove me")
      path = "/api/tasks/#{created['id']}"

      delete path
      expect(response).to have_http_status(:no_content)
      expect(response.body).to be_empty

      get path
      expect(response).to have_http_status(:not_found)

      delete path
      expect(response).to have_http_status(:not_found)
      expect(json).to eq("error" => "Task not found")

      delete "/api/tasks/not-a-uuid"
      expect(response).to have_http_status(:not_found)
    end
  end

  it "returns a generic 500 without the exception's message" do
    allow_any_instance_of(TaskPolicy::Scope).to receive(:resolve)
      .and_raise(ActiveRecord::ConnectionNotEstablished, "connection refused to secret-host")

    get "/api/tasks"

    expect(response).to have_http_status(:internal_server_error)
    assert_schema_conform(500)
    expect(response.body).to eq('{"error":"Internal Server Error"}')
  end
end
