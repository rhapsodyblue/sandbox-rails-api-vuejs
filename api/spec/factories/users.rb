FactoryBot.define do
  factory :user do
    issuer { Rails.configuration.x.keycloak.issuer }
    sequence(:subject) { |n| "00000000-0000-4000-8000-#{n.to_s.rjust(12, '0')}" }
    sequence(:username) { |n| "user#{n}" }

    trait :admin do
      role { :admin }
    end
  end
end
