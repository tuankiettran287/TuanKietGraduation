# Vercel deployment preparation

Latest user steering extends horizontal-card integration: organize project folders so user can deploy on Vercel. Implement preparation now, without publishing or requesting credentials in chat. Preserve localhost5173, integrated sample7 and all existing UI/functions.

## Scope and design

- Keep conventional Vite structure (`src/`, `public/`, root index.html). Add root `api/` with only actual Vercel function entrypoints for health and RSVP; shared backend helpers belong under `server/`, not deployable route folders. Separate storage adapters cleanly, retain compatibility imports where necessary.
- Add `vercel.json`, `.vercelignore`, environment example with placeholders, Node engine setting and clear Vietnamese deployment guide. Exclude QA, data, local exports and original design/source archives from upload; preserve user originals on disk. No unrelated broad source moves or framework migration.
- Local RSVP keeps atomic JSON. Deployed Vercel RSVP must use persistent Supabase Postgres via server-only environment variables and a supplied idempotent SQL setup script. Prefer built-in fetch REST/RPC, no unnecessary frontend SDK. Support save/update by same UUID, timestamps and created flag/API contract. Service-role secret never enters Vite public environment or response/logs. SQL should keep guest responses inaccessible to anonymous clients (RLS/revokes) and allow server-only access.
- Vercel must never silently fall back to ephemeral filesystem. Missing deployment storage config returns honest unavailable response; static site/card generator still works. Normal local dev keeps JSON without external setup. Document exactly which setup requires user account/env and that cloud persistence cannot be live verified without those credentials.
- Vercel handler must handle parsed req.body and Node request streams correctly, enforce existing16KB/type/method/validation rules, keep same-origin protection compatible with trusted Vercel TLS termination without generally trusting arbitrary forwarded headers on local server, and reuse normalized payload/store contract.

## Evidence / authoritative docs

Vercel Vite guidance https://vercel.com/docs/frameworks/frontend/vite and functions https://vercel.com/docs/functions/runtimes/node-js support root api functions; config https://vercel.com/docs/project-configuration/vercel-json. Supabase API https://supabase.com/docs/guides/api provides REST API /rest/v1; verify current primary documentation for SQL/RPC and secret behavior as needed.

## Ownership and acceptance

Antigravity platform implementation owns api/server/storage/config/ignore/env/scripts/schema/deployment docs and relevant tests; no visual changes. Independent QA currently checking frozen horizontal-card build must first finish its existing checks; platform owner may prepare files concurrently but must not rebuild dist or alter existing backend paths until that reviewer acknowledges its current suite finished. Coordinate through root. Then final build/test plus simulated Vercel handler requests and mocked persistent store tests for new/update/failure/missing config/body variants/HTTPS origin; verify no secret in dist and upload exclusions. Independent reviewer checks final platform work after READY. No actual cloud deployment or connection performed without credentials.

## Active coordination

Same run `run_a80f95e30708`. Platform product owner `task_afa7becd8706` / `ctx_1ab542c4b0d0`, visible Antigravity terminal `term_9c1f150e-72e8-42b7-a35c-3424f63c3df1`; QA `task_c0e331df6cd6` / `ctx_620f33ea25a1`, terminal `term_1ca35af4-360c-4f74-9349-5971e97e082d`, original horizontal task extended by user steering. Horizontal suite accepted and closed at15:38:44Z (`msg_ea807766157d`); root cleared backend/build barrier in `msg_6dcbe708c12d` at15:39:01Z. No frontend edits authorized. Local Node v22.20.0, Vercel CLI not installed; no deployment/link/login should be attempted for this preparation-only request.

## Implemented and verified

Platform implementation succeeded in `msg_5ab89e6e2189`: standard `api/` entrypoints, shared HTTP/validation, local JSON and Supabase fetch/RPC adapters, RLS schema, Vercel config/ignores/environment example and Vietnamese deployment guide.35 tests/build pass; original frontend hashes remain unchanged (`dist/index.html`3226A05673BC1CBFB19C813405B07F54D9EE57F8FCF8DC21AB0F7AC54A090227). Root routed and owner fixed timestamptz defaults to native now() plus promptly rejecting consumed/destroyed request streams.

Proven owner terminal was reused for metadata-only `task_c61fdfc11721` / `ctx_79a8a7647397`, succeeded `msg_abd25a508b90`, then released. Final .gitignore ignores .env* while allowing .env.example; README and lock root engines match Node22.x. Final hashes: .gitignore347196EABF1D9D74795A2764E3F3A73340F719C5F156FF24D3E188BC47677484; README D3D47A23A91BCB69D467394ADC61CB94D4F4A16E5F7B049B8AF831932D503908; lock82634CC86C531C853C935DBD28EF994089F280E5889CA10EC3CF56F5FAC2B361; deploy guide8A4B2987CA2FB2C295557E79E9B735F85E1B92D2C62E20E3BD72D6FDE35151DA.

Prior independent reviewer reported platform runtime/API PASS in `msg_a2e51d01256e`, including HTTP/body/proxy limits, provider mock create/update and errors, secret redaction, no filesystem fallback and unchanged frontend. Root also executed exact schema D985D96650A219AED9A39CEFD9BFFA98109D77C1F98447A3D7091A815B0141A2 against QA-only in-memory PostgreSQL19/PGlite0.6.3: rerunnable schema, UUID create/update, creation timestamp retention, timezone correctness, invalid data rejection, RLS and anon/authenticated access denial all passed. Evidence `.qa/integration-v9/coordinator-sql-{check.mjs,result.json}`. Database closed; product dependencies and real data untouched. No live Supabase connection or cloud deployment verified without account credentials.

## Recovery after Orca restart (2026-12-15)

Runtime changed and the old reviewer terminal was positively marked missing/abandoned before final worker_done; report synthesis had not been saved. Root loaded recovery instructions, accepted interrupted-attempt outcome and released its missing resource. `run-use` rebound the existing run (consumer generation2). Task was restored to ready by recovery; attempted --retry-of was rejected task_not_startable with no new dispatch. After inspecting task/dispatch, started the same ready QA task without retry flag as `ctx_d99f61dee225` in Antigravity terminal `term_b9e47f67-da3b-4b0f-ace0-a7d461f329f4`. Explicit final READY and bounded report/harness completion instructions sent as `msg_920f48db30c2`; no product edits or broad UI rerun required.

Local dev server also stopped with the prior session; root restarted `npm run dev -- --port5173 --strictPort` in exec session24561. Home and /api/health both returned200 with real `.data/rsvps.json` absent. Opened composer in browser page `fe2602ca-2e05-4827-b969-359559166d15`.

## Final acceptance

Resumed Antigravity QA succeeded in `msg_b94fd7cc2b5e` at2026-12-15T02:47:55Z. Root read and accepted `.qa/integration-v9/review-platform-report.md` plus actual `review-platform-verify-result.json`:35/35 tests,8/8 independent handler/provider/hygiene checks, all frozen build/metadata hashes and local HTTP200 smoke passed. Existing rendered horizontal-card/PNG acceptance remains valid; no product changes occurred during recovery. Reviewer incorporated actual PostgreSQL schema execution evidence, clearly distinguishing local SQL/provider mocks from unverified live cloud. QA worker released before acknowledging `delivery_2a40a8a5f90e`; localhost5173 remains running, live data absent, no public deployment performed. Repository preparation and integration work are complete; user-owned cloud setup consists of running schema.sql and setting the two server-only environment values per docs/deploy-vercel.md.
