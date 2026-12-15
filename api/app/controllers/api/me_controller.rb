module Api
  # The signed-in user, for the sidebar ("Signed in as alice (admin)"). The
  # role is in the database, not in the token, so the SPA asks for it here.
  class MeController < ApplicationController
    def show
      render json: { username: Current.user.username, admin: Current.user.admin? }
    end
  end
end
