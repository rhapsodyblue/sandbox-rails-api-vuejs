# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_12_15_230755) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"

  create_table "tasks", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.string "title", null: false
    t.text "description"
    t.string "status", default: "TODO", null: false
    t.string "priority", default: "MEDIUM", null: false
    t.datetime "due_date"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.uuid "owner_id", null: false
    t.index ["created_at"], name: "index_tasks_on_created_at"
    t.index ["owner_id"], name: "index_tasks_on_owner_id"
    t.check_constraint "char_length(description) <= 2000", name: "tasks_description_length_check"
    t.check_constraint "char_length(title::text) >= 1 AND char_length(title::text) <= 200", name: "tasks_title_length_check"
    t.check_constraint "priority::text = ANY (ARRAY['LOW'::character varying::text, 'MEDIUM'::character varying::text, 'HIGH'::character varying::text])", name: "tasks_priority_check"
    t.check_constraint "status::text = ANY (ARRAY['TODO'::character varying::text, 'IN_PROGRESS'::character varying::text, 'DONE'::character varying::text])", name: "tasks_status_check"
  end

  create_table "users", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.string "issuer", null: false
    t.string "subject", null: false
    t.string "username", null: false
    t.string "role", default: "user", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["issuer", "subject"], name: "index_users_on_issuer_and_subject", unique: true
    t.index ["username"], name: "index_users_on_username"
    t.check_constraint "role::text = ANY (ARRAY['user'::character varying, 'admin'::character varying]::text[])", name: "users_role_check"
  end

  add_foreign_key "tasks", "users", column: "owner_id"
end
