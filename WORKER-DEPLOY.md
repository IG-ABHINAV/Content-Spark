# Content Spark / GitHub-synced Cloudflare Worker candidate

This is a local candidate. Nothing has been pushed, bound, or deployed. Ordinary site navigation and local drafts remain public; only the signed-in owner can access AI. There is no background provider call while browsing or typing.

## Before enabling deployment

- Rotate/revoke the credential previously committed to the public repository. Remove the tracked .env using a secure index-only deletion (git rm --cached .env), and do not copy its old contents, include them in a user-facing diff, or transfer Git history with credentials to a new project. Do not reuse it even if deployment succeeds. Removing a tracked file does not rotate a credential.
- Review the source patch in the existing GitHub repo; use main as the Cloudflare build source after the approved merge. Restrict the Cloudflare GitHub app grant to this repository.
- Create an owner-only Cloudflare Access self-hosted application matching the exact intended host and /api/ai/*; do not protect the whole 3D site. Use the organization's MFA-capable identity provider as appropriate. The code also verifies the Access-signed assertion, exact issuer, app audience, expiry, and owner email.
- Set ACCESS_TEAM_DOMAIN to the team hostname without scheme; ACCESS_AUD to the Access application's audience; OWNER_EMAIL to the allowed owner's verified email; and GEMINI_MODEL to a currently supported Gemini GenerateContent model authorized by that API project. Configure a fresh, API-restricted GEMINI_API_KEY as a Worker Secret, not a Vite or build environment variable. Never paste the key in chat or source. Provision appropriate Google project quotas to bound spend; Cloudflare binding limits are per location, not global.
- Confirm the namespace_id in wrangler.jsonc is unused in the account. Confirm the deploy target/name is new or explicitly approved. workers_dev and preview_urls are intentionally false; do not enable a hostname until Access routing is confirmed. Publishing, assigning a hostname, and DNS are separate actions.

## Build and verify

Use the native Cloudflare Workers Git integration; no file upload. Build command npm run build, deployment command npx wrangler deploy (pin the chosen Wrangler version before production). Workers serves dist through the static-assets binding with SPA fallback and handles /api/* via the Worker first. The build ignores .env, clears VITE_* process variables, then blocks output containing known credential markers or the Google endpoint. The old Google site verification file is omitted.

Run npm run test:worker for the signed synthetic Access and Gemini mock suite; the tests never use real API credentials or contact Google. On an authorized Worker preview exercise public 3D navigation, unauthenticated API denial, owner sign-in and explicit Generator/Suggestions runs, and nested-route loading. Verify the served public JavaScript contains no credential or provider endpoint. This cross-origin move does not migrate old local drafts.

Primary sources:
- https://developers.cloudflare.com/workers/configuration/secrets/
- https://developers.cloudflare.com/workers/configuration/cloudflare-access/
- https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
- https://developers.cloudflare.com/workers/static-assets/binding/
- https://ai.google.dev/gemini-api/docs/api-key
