class CreateTasks < ActiveRecord::Migration[8.1]
  def change
    create_table :tasks, id: :uuid do |t|
      t.string :title, null: false
      t.text :description
      # Upper-case values, matching the other sandboxes and the API contract.
      t.string :status, null: false, default: "TODO"
      t.string :priority, null: false, default: "MEDIUM"
      t.datetime :due_date

      t.timestamps
    end

    # The list endpoint returns the newest tasks first.
    add_index :tasks, :created_at

    # The database backs up the model validations (app/models/task.rb).
    add_check_constraint :tasks, "char_length(title) BETWEEN 1 AND 200", name: "tasks_title_length_check"
    add_check_constraint :tasks, "char_length(description) <= 2000", name: "tasks_description_length_check"
    add_check_constraint :tasks, "status IN ('TODO', 'IN_PROGRESS', 'DONE')", name: "tasks_status_check"
    add_check_constraint :tasks, "priority IN ('LOW', 'MEDIUM', 'HIGH')", name: "tasks_priority_check"
  end
end
