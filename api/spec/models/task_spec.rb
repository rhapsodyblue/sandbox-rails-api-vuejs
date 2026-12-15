require "rails_helper"

RSpec.describe Task do
  def errors_for(attributes, field)
    task = described_class.new(attributes.merge(owner: build(:user)))
    task.validate
    task.errors.where(field).map(&:message)
  end

  it "defaults to To do and medium priority" do
    task = create(:task)

    expect(task.status_before_type_cast).to eq("TODO")
    expect(task.priority_before_type_cast).to eq("MEDIUM")
  end

  it "strips leading and trailing whitespace from the title, Unicode spaces included" do
    expect(described_class.new(title: " \t\u3000Write docs\u3000 ").title).to eq("Write docs")
  end

  it "requires a title that is not blank" do
    expect(errors_for({ title: nil }, :title)).to eq([ "Title is required" ])
    expect(errors_for({ title: "  " }, :title)).to eq([ "Title is required" ])
  end

  it "counts the title length in characters" do
    expect(errors_for({ title: "あ" * 200 }, :title)).to be_empty
    expect(errors_for({ title: "a" * 201 }, :title)).to eq([ "Title must be 200 characters or fewer" ])
  end

  it "limits the description to 2000 characters" do
    expect(errors_for({ title: "A", description: "あ" * 2000 }, :description)).to be_empty
    expect(errors_for({ title: "A", description: "a" * 2001 }, :description))
      .to eq([ "Description must be 2000 characters or fewer" ])
  end

  it "rejects unknown statuses" do
    expect(errors_for({ title: "A", status: "ARCHIVED" }, :status))
      .to eq([ "Status must be one of TODO, IN_PROGRESS, DONE" ])
  end

  it "lists the newest tasks first" do
    older = create(:task, created_at: 2.minutes.ago)
    newer = create(:task, created_at: 1.minute.ago)

    expect(described_class.newest_first).to eq([ newer, older ])
  end

  describe "database constraints" do
    # Bypass the model's validation: the constraints still reject these.
    let(:owner) { create(:user) }

    def insert(columns, values)
      described_class.connection.execute(
        "INSERT INTO tasks (owner_id, created_at, updated_at, #{columns}) VALUES ('#{owner.id}', now(), now(), #{values})"
      )
    end

    [
      [ "title", "repeat('x', 201)" ],
      [ "title", "''" ],
      [ "title, description", "'A', repeat('x', 2001)" ],
      [ "title, status", "'A', 'ARCHIVED'" ],
      [ "title, priority", "'A', 'URGENT'" ]
    ].each do |columns, values|
      it "rejects (#{columns}) = (#{values})" do
        expect { insert(columns, values) }.to raise_error(ActiveRecord::StatementInvalid, /check constraint/)
      end
    end

    it "requires an owner" do
      expect {
        described_class.connection.execute("INSERT INTO tasks (title, created_at, updated_at) VALUES ('A', now(), now())")
      }.to raise_error(ActiveRecord::NotNullViolation)
    end
  end
end
