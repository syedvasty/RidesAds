# Uber integration

`UberIntegrationProvider` defines authorization, code exchange, refresh, profile/status, trip history, reconciliation, webhooks, and revocation. Local development uses a deterministic mock. The real provider remains disabled.

Enablement requires Uber approval, registered redirect URLs, documented products/scopes, webhook verification requirements, and legal/privacy review. Only endpoints present in Uber’s approved documentation may be implemented. RidesAds must never request or store an Uber password, scrape Uber, intercept notifications, use accessibility services, or call unofficial APIs.

Token material should use envelope encryption or secret-manager storage; `OAuthTokenReference` stores only an encrypted reference and key version.
