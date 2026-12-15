class CreateUsers < ActiveRecord::Migration[8.1]
  def change
    # People who signed in with Keycloak, created on their first API call. The
    # identity provider identifies them by (issuer, subject); the role lives
    # here, not in Keycloak.
    create_table :users, id: :uuid do |t|
      t.string :issuer, null: false
      t.string :subject, null: false
      t.string :username, null: false
      t.string :role, null: false, default: "user"

      t.timestamps
    end

    add_index :users, %i[issuer subject], unique: true
    add_index :users, :username
    add_check_constraint :users, "role IN ('user', 'admin')", name: "users_role_check"
  end
end
