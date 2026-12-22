# Live Authentik OIDC smoke test

Use an isolated, disposable Authentik **2026.11.1** installation. This test
uses HTTP on loopback and a synthetic verified identity. Never point it at
a shared instance. Install the web app dependencies and Playwright Chromium.

1. Publish Authentik port 9000 on `127.0.0.1:19073` and complete initial
   setup. Leave port 19075 unused for the simulated callback.
2. Create user `mw-test` with email `ada@example.test` and a temporary password.
   Use the default two-step username/password flow without additional prompts.
   To test group mapping, assign the user to a group such as
   `Mailwoman Live Auditors` and set `MW_AUTHENTIK_TEST_GROUP` to that exact name.
3. Create an OAuth2/OpenID provider with implicit consent, authorization code
   grant, confidential client ID `mailwoman`, temporary secret, an RSA signing
   key, per-application issuer, and this strict redirect URI
   `http://127.0.0.1:19075/api/sso/authentik/callback`.
4. Assign the default openid and profile scopes. For this isolated test only,
   replace the default email scope with a scope mapping named `email` using
   `return {"email": request.user.email, "email_verified": request.user.email == "ada@example.test"}`.
   Create an application with slug `mailwoman` and this provider. Allow the test user access.
5. Set `MW_AUTHENTIK_TEST_SECRET` and `MW_AUTHENTIK_TEST_PASSWORD` in the
   test process environment. From the repository root run
   `cargo test -p mw-sso --test authentik_live -- --ignored`.
6. Discard the temporary instance and credentials.

The test uses real discovery, Chromium login, and the library's code exchange
and identity verification. It reads the callback request from Chromium.
It checks the application end-session URL and verifies that the HTTP test
provider cannot enable a browser logout redirect. It does not start Mailwoman,
exercise server session creation or perform an HTTPS sign-out.
