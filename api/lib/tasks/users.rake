namespace :users do
  desc "Make a user an admin (sees every task): users:grant_admin[alice]. They must have signed in once."
  task :grant_admin, [ :username ] => :environment do |_task, args|
    set_role(args, :admin)
  end

  desc "Make an admin a regular user again: users:revoke_admin[alice]"
  task :revoke_admin, [ :username ] => :environment do |_task, args|
    set_role(args, :user)
  end

  def set_role(args, role)
    username = args[:username].presence or abort "Give a username, e.g. users:grant_admin[alice]"
    user = User.find_by(username:) or abort "No user named #{username}. They must sign in to the app once first."
    user.update!(role:)
    puts "#{user.username} is now #{role == :admin ? 'an admin' : 'a regular user'}."
  end
end
