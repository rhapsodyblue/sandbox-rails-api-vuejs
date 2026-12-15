Rails.application.routes.draw do
  # Every endpoint lives under /api (openapi/openapi.yaml). The SPA's dev server
  # proxies /api here, so the browser sees one origin.
  scope "/api", module: "api", defaults: { format: :json } do
    get "health", to: "health#show"
  end
end
