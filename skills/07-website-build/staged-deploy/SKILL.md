---
name: staged-deploy
description: The staged deployment pipeline for client websites. Use this when deploying a client site in waves, managing human approval gates (Checkpoint C per wave), collecting feedback, and iterating. Covers deploy-wave.mjs, deploy-pipeline.mjs, collect-feedback.mjs, apply-feedback.mjs, and iteration-loop.mjs.
---

# Staged Deployment Pipeline

Client websites deploy to production **incrementally, in waves** — not as a single
monolithic drop. Each wave is a meaningful, client-visible slice of the site that gets
its own Checkpoint C approval, deploys independently, and can be rolled back without
affecting earlier waves.

## Scripts

### `deploy-wave.mjs` — Single-wave deployer
```bash
node scripts/deploy-wave.mjs <slug> <wave-id> [--dry-run]
```
Deploys one wave. Enforces:
- Dependency chain (wave-2 requires wave-1 to be live).
- **Checkpoint C gate**: if `checkpoints/checkpoint-C-wave-{n}.json` does not exist
  with `status: "approved"`, the script **halts** and tells the human what to do.
- Pre-deploy link check.
- Updates `deployment-waves.json` status to `"live"` after deploy.

### `deploy-pipeline.mjs` — Full orchestrator
```bash
node scripts/deploy-pipeline.mjs <slug>
```
Walks through ALL waves in order. At each wave:
1. Shows the wave's pages and current approval status.
2. **PAUSES** for human input:
   - `ENTER` → deploy (if approved).
   - `stop` → halt the pipeline, preserve state, exit.
   - `skip` → descope the wave, move to post-launch enhancements.
3. After deploying, runs post-deploy QA.
4. After all waves: prints a deployment summary.

The pipeline is **resumable**: re-running it skips already-live waves and picks up
from where it left off.

### `collect-feedback.mjs` — Generate feedback forms
```bash
node scripts/collect-feedback.mjs <slug> --wave <n>
```
Generates `docs/feedback-wave-{n}.md` — a structured markdown checklist covering:
- Per-page and per-block feedback.
- Design, content, and functionality checks.
- Overall verdict: APPROVED / NEEDS CHANGES / STOP DEPLOYMENT.

### `apply-feedback.mjs` — Apply feedback to build brief
```bash
node scripts/apply-feedback.mjs <slug> --wave <n>
```
Reads the filled-in feedback form and:
- Auto-applies text swaps (patterns like `change "X" to "Y"`) across all blocks.
- Flags design/structural changes for manual implementation.
- Triggers a rebuild after applying changes.
- Warns that Checkpoint B is now stale (brief changed).

### `iteration-loop.mjs` — Interactive human-in-the-loop cycle
```bash
node scripts/iteration-loop.mjs <slug>
```
Repeating menu:
- **(a)** Review feedback and apply changes.
- **(b)** Build and deploy next wave.
- **(c)** Rebuild a deployed wave with changes.
- **(d)** Collect feedback for a live wave.
- **(e)** Stop.

The loop preserves state between runs. Type `quit` or choose (e) to exit.

## The Deployment Cycle

```
     ┌───────────────────────────┐
     │   Build Site (build-site)  │
     └─────────┬─────────────────┘
               │
     ┌─────────▼─────────────────┐
     │   Preview (--preview)      │
     └─────────┬─────────────────┘
               │
     ┌─────────▼─────────────────┐
     │ ✋ Checkpoint C Approval    │ ◄── Human reviews staging
     └─────────┬─────────────────┘
               │
     ┌─────────▼─────────────────┐
     │   Deploy Wave              │
     └─────────┬─────────────────┘
               │
     ┌─────────▼─────────────────┐
     │   Collect Feedback         │ ◄── Human fills in feedback form
     └─────────┬─────────────────┘
               │
     ┌─────────▼─────────────────┐
     │   Apply Feedback           │ ──► Auto-applies copy changes
     └─────────┬─────────────────┘      Flags design changes
               │
     ┌─────────▼─────────────────┐
     │   Rebuild + Re-approve     │
     └─────────┬─────────────────┘
               │
               ▼
          Next wave or STOP
```

## Wave Status Lifecycle

```
planned → building → in-review → live
                         │
                    ┌─────┘
                    ▼
              rolled-back → building → ...
                    │
                    ▼
                descoped
```

## Per-Tier Wave Defaults

| Tier | Waves | Typical composition |
|------|-------|---------------------|
| T1 (brochure) | 1–2 | Homepage first, inner pages second |
| T2 (+CMS+forms) | 2–3 | Static pages → CMS pages → forms/contact |
| T3 (booking) | 3–4 | Marketing → listings → booking flow → confirmations |
| T4 (custom API) | 4+ | Frontend shell → API integrations → admin |
