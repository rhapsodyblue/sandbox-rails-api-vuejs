Rails.application.routes.draw do
  # Every endpoint lives under /api (openapi/openapi.yaml). The SPA's dev server
  # proxies /api here, so the browser sees one origin.
  scope "/api", module: "api", defaults: { format: :json } do
    get "health", to: "health#show"
    get "me", to: "me#show"
    # Only the contract's methods: PATCH, for example, is a 404 like any unknown route.
    get "tasks", to: "tasks#index"
    post "tasks", to: "tasks#create"
    get "tasks/:id", to: "tasks#show"
    put "tasks/:id", to: "tasks#update"
    delete "tasks/:id", to: "tasks#destroy"
  end

  # Anything else, including other methods on known paths, is a JSON 404.
  match "/", to: "application#route_not_found", via: :all
  match "*path", to: "application#route_not_found", via: :all
end
