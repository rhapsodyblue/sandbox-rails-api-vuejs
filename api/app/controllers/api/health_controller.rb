module Api
  # GET /api/health: the API is up. Does not touch the database.
  class HealthController < ApplicationController
    allow_unauthenticated_access

    def show
      render json: { status: "ok" }
    end
  end
end
