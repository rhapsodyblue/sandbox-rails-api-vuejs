class AddOwnerToTasks < ActiveRecord::Migration[8.1]
  def up
    # Existing tasks have no owner to give them. Stop instead of guessing; in
    # development, delete them first (`bin/rails runner "Task.delete_all"`) and
    # add the samples again with `bin/rails "tasks:seed[alice]"`.
    if select_value("SELECT EXISTS (SELECT 1 FROM tasks)")
      raise ActiveRecord::IrreversibleMigration, "Tasks exist without an owner. Delete them before migrating."
    end

    add_reference :tasks, :owner, type: :uuid, null: false, index: true, foreign_key: { to_table: :users }
  end

  def down
    remove_reference :tasks, :owner, foreign_key: { to_table: :users }
  end
end
