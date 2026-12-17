# ScopeGuard

**Scope changes, settled.** ScopeGuard is a focused MERN application that helps freelancers turn informal “can you also add this?” requests into explicit, client-approved changes. The original agreement stays visible, every request has a decision trail, and only approved changes move the revised hours and fee.

> **The invariant:** `original agreement + approved changes = revised agreement`. Pending, declined and withdrawn requests never contribute to the revised totals.

## Why ScopeGuard?

Fixed-fee projects often expand through small verbal requests. Existing business suites can manage contracts, proposals and invoices, but a solo freelancer still needs a lightweight answer to four questions:

1. What was originally agreed?
2. What extra work is being requested?
3. Did the client approve or decline it?
4. What is the agreement worth now?

ScopeGuard answers those questions in one place. It does not try to replace an invoicing, accounting or project-management suite.

## Screenshots

### Freelancer dashboard

![ScopeGuard dashboard showing active agreements, approved additions and pending value](docs/screenshots/01-dashboard.png)

### Agreement ledger and change approvals

![Northstar Website Redesign ledger showing original, approved, revised and pending totals](docs/screenshots/02-project-ledger.png)

### Client decision portal

![Private client portal with a pending request and decision history](docs/screenshots/03-client-portal.png)

### Mobile client portal

<img src="docs/screenshots/04-mobile-portal.png" width="360" alt="Responsive mobile view of the ScopeGuard client portal" />

The screenshots are captured from the running application with the seeded demo account, not from static mockups.

## Features and workflows

- **Private draft agreements:** Record the client, agreed scope summary, original hours and original fee before anything is shared.
- **Locked baseline:** Creating the client link activates the project and freezes the original agreement so approved changes cannot be diluted by later edits.
- **Structured change requests:** Add a title, explanation, additional time and additional fee. Every new request starts as `pending`.
- **Separate totals:** Original, approved, revised and pending values are displayed independently. Pending work is labelled “not included”.
- **Client portal without a client account:** An unguessable, revocable link displays only that agreement and its requests, then lets the client approve or decline each pending request once.
- **Final decisions:** Client approval or decline cannot be edited or replayed. A concurrent second decision receives `409 Conflict`.
- **Request lifecycle:** Pending requests can be edited or withdrawn by the freelancer. Approved and declined requests are immutable.
- **Link lifecycle:** Rotate a link to invalidate the previous one, disable sharing without changing the baseline, or enable sharing again with a new token.
- **Audit trail:** Project, share and request actions are recorded with actor type, actor name, action, related record and timestamp.
- **Archive:** Archived projects are read-only and their client links stop working.
- **Responsive UI:** Purpose-built desktop and mobile layouts include loading, empty, success and error states.
- **Readable errors:** API validation errors map to useful form messages, and unexpected failures use a consistent error shape.

### Main workflow

```mermaid
sequenceDiagram
    actor F as Freelancer
    participant S as ScopeGuard
    participant C as Client

    F->>S: Create draft agreement
    F->>S: Enable client link
    Note over S: Original baseline locks<br/>Project becomes active
    F->>S: Record extra work as pending
    S->>C: Private portal link
    C->>S: Review request
    alt Approved
        C->>S: Approve once
        Note over S: Request joins approved totals<br/>Revised = original + approved
    else Declined
        C->>S: Decline once
        Note over S: Revised totals stay unchanged
    end
```

## Technology

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React, Vite, React Router, TanStack Query | Responsive SPA, routing, server-state caching and invalidation |
| Styling | Hand-written CSS with a small design-token system | Purpose-built responsive interface without a heavy component framework |
| Backend | Node.js, Express | REST API, authentication, validation, rate limiting and static production hosting |
| Database | MongoDB with Mongoose | Users, projects, change requests and audit events |
| Validation | Zod and Mongoose constraints | Request-shape validation plus persistence-level integrity |
| Authentication | bcrypt password hashes, signed JWT in an `HttpOnly` cookie | Password protection and session management |
| Testing | Vitest, Supertest, React Testing Library, Playwright | Unit, API integration, component and browser workflow checks |
| Security | Helmet, CORS allow-list, login/decision rate limits, hashed share tokens | Reduced exposure and abuse resistance |

Money is stored as integer **paise**, never floating-point rupees. Durations are stored as integer **minutes**. API responses expose these canonical integers; the UI converts them for entry and display.

## Architecture

ScopeGuard is a modular monolith. One React application talks to one Express API, and Express serves the production client bundle so browser sessions stay same-origin.

```mermaid
flowchart LR
    subgraph Browser
        UI[React SPA]
        CP[Client Portal]
    end

    subgraph Node["Node.js + Express"]
        MW[Auth, validation, rate limits, error middleware]
        AUTH[Auth module]
        PROJ[Projects module]
        CHG[Change requests module]
        PORTAL[Token-scoped portal module]
        RULE[Agreement calculation service]
        AUDIT[Audit service]
    end

    subgraph Data["MongoDB"]
        USERS[(User)]
        PROJECTS[(Project)]
        CHANGES[(ChangeRequest)]
        EVENTS[(AuditEvent)]
    end

    UI -->|JSON + HttpOnly cookie| MW
    CP -->|Private token| MW
    MW --> AUTH
    MW --> PROJ
    MW --> CHG
    MW --> PORTAL
    AUTH --> USERS
    PROJ --> PROJECTS
    CHG --> CHANGES
    PORTAL --> CHANGES
    PROJ --> RULE
    PORTAL --> RULE
    PROJ --> AUDIT
    CHG --> AUDIT
    PORTAL --> AUDIT
    AUDIT --> EVENTS
```

### Project structure

```text
.
├── client/
│   ├── src/
│   │   ├── api/              # Typed-by-convention fetch wrapper
│   │   ├── auth/             # Session context
│   │   ├── components/       # Shared shell, dialogs, ledger metrics
│   │   ├── lib/              # Exact money/time conversion and formatting
│   │   ├── pages/            # Auth, dashboard, project ledger, client portal
│   │   └── styles.css        # Design tokens, components, responsive rules
│   └── vite.config.js
├── server/
│   ├── src/
│   │   ├── config/           # Environment and database connection
│   │   ├── middleware/       # Authentication and centralized errors
│   │   ├── models/           # Mongoose schemas and indexes
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── projects/
│   │   │   ├── changes/
│   │   │   └── portal/
│   │   ├── services/         # Shared agreement arithmetic and audit recording
│   │   ├── scripts/          # Demo data
│   │   ├── utils/            # API errors, serializers, token helpers
│   │   ├── app.js            # Express composition
│   │   └── server.js         # Process lifecycle
│   └── tests/                # Unit and MongoDB integration tests
├── e2e/                      # Real-browser approval workflow
├── docs/                     # Screenshots and Code0 development record
├── scripts/                  # Reproducible screenshot capture
├── playwright.config.js
└── render.yaml
```

### Backend module boundaries

- **Auth:** Registration, login, logout and current-user lookup. Passwords are hashed with bcrypt; the JWT is delivered in an `HttpOnly`, `SameSite=Lax` cookie and is `Secure` in production by default.
- **Projects:** Owner-scoped CRUD, draft editing, baseline locking, archive and share-token lifecycle.
- **Changes:** Owner-scoped request creation, pending edits and withdrawal. Final client decisions are intentionally absent from this module.
- **Portal:** A capability link acts as the client’s authorization. It returns a deliberately limited projection and owns the only endpoints that can approve or decline.
- **Agreement service:** One pure function computes all totals. Controllers never trust a client-supplied revised total.
- **Audit service:** Records meaningful state changes without storing share tokens or password data.

### Data model

| Collection | Key fields | Important constraints |
|---|---|---|
| `User` | `name`, normalized `email`, `passwordHash` | Unique email; hash is excluded from ordinary queries and never serialized |
| `Project` | `owner`, client/title/scope, `originalMinutes`, `originalFeePaise`, `status`, `shareEnabled`, hashed token | Draft → active → archived; original values cannot be patched after sharing |
| `ChangeRequest` | `project`, `createdBy`, title/description, added minutes/fee, `status`, decision note/time | Pending, approved, declined or withdrawn; additive values only |
| `AuditEvent` | `project`, actor type/name, action, entity reference, metadata | Append-only trail used for transparency |

Only `User` → `Project` ownership is needed for authorization. A `ChangeRequest` reaches its owner through its project, and every freelancer query includes that owner filter. The portal never exposes owner email, internal user IDs or the token hash.

### Approval consistency

The client decision uses one conditional MongoDB operation:

```js
ChangeRequest.findOneAndUpdate(
  { _id: changeId, project: projectId, status: "pending" },
  { $set: { status: decision, decisionNote: note, decidedAt: new Date() } },
  { returnDocument: "after", runValidators: true }
)
```

Only the request that moves the record out of `pending` gets a document back. In a real double-click or race, one call succeeds and the other receives `409 ALREADY_DECIDED`; the total is never counted twice.

## Setup and installation

### Prerequisites

- Node.js 20 or newer (developed and tested with Node 22)
- npm 10 or newer
- A local MongoDB server or a MongoDB Atlas connection string
- Google Chrome for the optional Playwright end-to-end test and screenshot script

### 1. Install dependencies

```bash
git clone https://github.com/redddyyashwanth04/ScopeGuard.git
cd scopeguard
npm install
```

### 2. Configure environment variables

PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS/Linux:

```bash
cp .env.example .env
```

| Variable | Example | Notes |
|---|---|---|
| `NODE_ENV` | `development` | Use `production` for the built deployment |
| `PORT` | `4000` | API port; production also serves the React build |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/scopeguard` | Local MongoDB or an Atlas URI; never commit it |
| `JWT_SECRET` | a long random string | Required in production; generate with a password manager or `openssl rand -hex 32` |
| `CLIENT_URL` | `http://localhost:5173` | Exact allowed browser origin; in single-service production use the deployed HTTPS origin |
| `COOKIE_SECURE` | `false` | `true` for production HTTPS; production defaults to secure if omitted |

### 3. Seed the demonstration account

With MongoDB running and `MONGO_URI` configured:

```bash
npm run seed
```

The seed is safe to repeat for demonstration: it resets only projects belonging to `demo@scopeguard.local`.

| Demo detail | Value |
|---|---|
| Email | `demo@scopeguard.local` |
| Password | `ScopeDemo!2026` |
| Northstar client portal | `/portal/KVIGA7d-BebLr0giE2aMGAY7tnq9P2hfVRCDkV4VY3o` |
| Atlas client portal | `/portal/ceuW5XU_lAtMYkLsByhsqBAtr6On43SKKRVXwqSYMik` |

The demo account contains three projects: an active project with approved, declined and pending requests; a second active project; and a private draft. Do not store real client information in the public demo account.

## Run the application

### Development

```bash
npm run dev
```

- React with hot reload: <http://localhost:5173>
- Express API: <http://localhost:4000>
- Health check: <http://localhost:4000/api/health>

Vite proxies `/api` to Express during development.

### Production-style local run

```bash
npm run build
npm start
```

Open <http://localhost:4000>. Express serves both `/api/*` and the built React application, including client-side route fallback.

## Testing and debugging

### Automated test suites

```bash
# All backend and frontend tests
npm test

# Backend only: agreement arithmetic plus real MongoDB integration tests
npm run test:server

# React only: conversion and agreement-summary component tests
npm run test:client
```

For the real-browser workflow, start the application first, then:

```bash
npm run test:e2e
```

The Playwright test registers a fresh freelancer, creates and shares an agreement, records a ₹2,500 / 2.5-hour request, approves it as the client, and verifies that the revised agreement changes from ₹40,000 / 40 hours to ₹42,500 / 42h 30m exactly once. It uses the installed Chrome channel and defaults to `http://127.0.0.1:4000`; override with `E2E_BASE_URL`.

### Recorded result

Result from the final local verification run:

| Suite | Tests | Result |
|---|---:|---|
| Backend unit and integration | 14 | Passed |
| React conversion and component | 8 | Passed |
| Playwright browser workflow | 1 | Passed |
| **Total** | **23** | **Passed** |

The backend integration suite runs against an isolated real MongoDB process through `mongodb-memory-server`; it does not mock Mongoose operations.

### What is covered

- Agreement arithmetic: pending exclusion, approved inclusion, declined/withdrawn exclusion, no-charge changes and large integer amounts.
- Authentication: normalized email, password hashing, duplicate registration, invalid credentials, logout and session expiry behavior.
- Validation: malformed project/request amounts and field rules.
- Ownership: another freelancer cannot list, read, modify, share, archive or add requests to a project they do not own.
- Baseline rules: draft edits work; activation locks original terms.
- Request states: pending edits and withdrawal; final decisions reject later edits and decisions.
- Share tokens: private projection, hashing, rotation, disabling and invalid/old links.
- Concurrency: simultaneous approve/decline calls produce exactly one winner, one `409`, one final status and one decision audit event.
- Browser workflow: complete registration → agreement → share → request → approval → updated totals path.

### Real issues found and fixed during development

1. **Half-hour input mismatch:** Component tests caught that the UI documentation and example tests allowed `1.5` hours while the regular expression only accepted two-decimal quarter-hour forms. The converter was corrected and now accepts `0.5`, `0.50`, `1.5`, `1.50`, `8.25` and similar valid quarter-hour values while rejecting values such as `1.33`.
2. **Duplicate decisions:** Approval is designed around a conditional atomic update rather than a read-then-write check. The race regression test fires approve and decline concurrently and verifies that only one outcome is stored and counted.
3. **Dependency advisory:** The initial Mongoose 8 line and the original test database runner pulled MongoDB driver versions affected by published advisories. They were upgraded to patched major versions, deprecated Mongoose update options were removed, and all suites were rerun. The final `npm audit` reports zero vulnerabilities across production and development dependencies.

The existing suites pass, but Code0’s later authorization review identified concurrency gaps that those tests do not cover. Those findings were verified against the current implementation during documentation review and are listed honestly under [Known limitations and next steps](#known-limitations-and-next-steps); they were not silently presented as fixed.

## API overview

All success responses use `{ "data": ... }`. Errors use:

```json
{
  "error": {
    "code": "ALREADY_DECIDED",
    "message": "This request has already been approved."
  }
}
```

Validation failures may add a `fields` map. The API uses `400`, `401`, `404`, `409`, `429` and `500` consistently; unauthorized tenant resources return `404` to avoid confirming that an identifier exists.

### Authentication

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Create account and session |
| `POST` | `/api/auth/login` | Public, rate-limited | Authenticate |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |
| `GET` | `/api/auth/me` | Session | Restore current user |

### Freelancer projects

All routes below require a valid session and scope every query to `req.user`.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/projects` | Dashboard list with derived summaries and pending counts |
| `POST` | `/api/projects` | Create private draft |
| `GET` | `/api/projects/:projectId` | Agreement, requests, derived totals and audit |
| `PATCH` | `/api/projects/:projectId` | Edit original terms while still draft |
| `POST` | `/api/projects/:projectId/share/enable` | Activate/reshare and return a new raw link token once |
| `POST` | `/api/projects/:projectId/share/rotate` | Invalidate old token and return a replacement |
| `DELETE` | `/api/projects/:projectId/share` | Disable portal access |
| `POST` | `/api/projects/:projectId/archive` | Make read-only and revoke sharing |

### Change requests

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/projects/:projectId/changes` | List the project’s requests |
| `POST` | `/api/projects/:projectId/changes` | Create a pending request on an active project |
| `PATCH` | `/api/projects/:projectId/changes/:changeId` | Edit a pending request |
| `DELETE` | `/api/projects/:projectId/changes/:changeId` | Withdraw a pending request |

### Client portal

These routes are authorized only by the high-entropy token in the URL. Only a SHA-256 digest is stored in MongoDB.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/portal/:token` | Return a limited client-facing agreement projection |
| `POST` | `/api/portal/:token/changes/:changeId/decision` | Atomically approve or decline one pending request |

## Security and data-integrity choices

- Passwords use bcrypt with a cost factor of 10 and are never returned by the API.
- Session JWTs live in `HttpOnly` cookies; production defaults to `Secure`.
- Login and portal decision routes have rate limits.
- Share tokens contain 256 bits of randomness, are stored only as SHA-256 hashes and cannot be recovered after creation.
- Helmet sets safer response headers; CORS allows only the configured client origin with credentials.
- Zod validates API input before application logic. Mongoose adds enum, length, integer and range constraints.
- Owner-scoped queries prevent horizontal access between freelancer accounts.
- Client responses omit owner email, internal creator fields, password data and token hashes.
- Financial and time totals are derived on the server from stored records.
- The original baseline is immutable after sharing; client decisions are one-way state transitions.
- Secrets belong in environment variables; `.env` files are ignored.

## Deployment

The included [`render.yaml`](render.yaml) describes a single Node web service. MongoDB runs separately on MongoDB Atlas.

1. Create an Atlas cluster, database user and connection string. Allow connections from the hosting service.
2. Push this repository to GitHub.
3. Create a Render Blueprint or Web Service from the repository. Use:
   - Build command: `npm install && npm run build`
   - Start command: `npm start`
   - Health check: `/api/health`
4. Set `MONGO_URI`, a generated `JWT_SECRET`, and `CLIENT_URL` to the final HTTPS application URL. Keep `NODE_ENV=production` and `COOKIE_SECURE=true`.
5. Run `npm run seed` once from a trusted machine with `MONGO_URI` pointing at the Atlas database, or create an account through the deployed UI.
6. Open the deployed URL in an incognito window, sign in with the demo account and verify the Northstar portal link uses the deployed HTTPS origin.

Do not put a database URI or JWT secret into the repository. A free host may sleep after inactivity, so allow time for the first request.

### Submission links

Before sending the application to Frigga, replace these two placeholders:

- **Public repository:** `https://github.com/redddyyashwanth04/ScopeGuard`
- **Live demonstration:** `https://YOUR-DEPLOYED-APP.example`

The repository should be checked in a logged-out browser.

## AI development experience — Code0

I used the **Code0 VS Code extension** as a reviewer and reasoning partner in five real sessions. Code0 inspected the repository, explained behavior, traced races and proposed follow-up work. These conversations were review-oriented: **Code0 did not directly edit repository files in these sessions**, and no Code0-generated code is claimed. Its findings were checked against the current source and test suites before being recorded.

The detailed record, including the actual prompts, findings, my decisions and verification, is in [docs/code0-development-log.md](docs/code0-development-log.md).

| # | Development activity | How Code0 helped | What I independently verified | Final outcome |
|---:|---|---|---|---|
| 1 | Understand the project and local startup | Mapped the React/Express/MongoDB architecture, explained the agreement workflow and identified the missing database service and `.env` as startup blockers | Checked its explanation against `README.md`, package scripts and environment configuration; reran the application test suites during documentation review | Clarified the intended development and production startup paths. Code0 could not complete the launch inside its sandbox because Docker access was blocked; no repository files were changed. |
| 2 | Review authorization and state transitions | Found no direct cross-owner IDOR in normal sequential checks, but identified a high-risk pending-edit/approval race, archive and link-revocation fencing gaps, concurrent share-operation races and the development JWT fallback risk | Located the pre-check-then-write code in `change.service.js` and `project.service.js`, confirmed the fallback in `env.js`, and checked the existing integration-test coverage. The backend suite passes 14 tests, but those races are not covered. | Accepted the findings as valid unresolved engineering risks and documented them under Known limitations. No production code was changed in the Code0 session. |
| 3 | Trace two competing client decisions | Explained why the conditional `findOneAndUpdate({ status: "pending" })` lets only one approve/decline win and why derived totals cannot count it twice. It also identified remaining audit, revocation, edit and durability edge cases. | Inspected the atomic filter in `portal.service.js` and the concurrent approval/decline test in `workflow.test.js`; reran `npm test`. | Confirmed the specific decision-versus-decision protection. The surrounding concurrency gaps remain documented follow-ups. No files were changed. |
| 4 | Review accessibility and state handling in the React client decision panel | Proposed request-specific accessible control names, an audible busy status, disabling the note while submitting, a synchronous in-flight guard, better full-page/refetch error handling, revised-total announcements, corrected mobile focus order and portal component tests | Inspected `PortalPage.jsx`, `AgreementMetrics.jsx`, `styles.css` and the frontend tests; reran `npm test`. Existing tests cover conversion and agreement metrics but do not include a `PortalPage` component test. | Produced a prioritized component backlog with user impact. No frontend files were edited in the Code0 session. |
| 5 | Identify the most valuable maintainability or test improvement | Compared several possible refactors and recommended closing the ownership-isolation integration-test gap instead of a low-value UI extraction | Checked the existing stranger test in `workflow.test.js`: it covers listing/reading, creating changes and archiving, but not draft baseline edits, share operations, change listing, pending edits or withdrawal. The passing suite therefore does not prove those denied paths. | Accepting the recommendation as a future regression test, not as implemented work. No test or source file was edited in the Code0 session. |

Code0’s most useful contribution was finding problems that the happy-path implementation and existing tests did not expose. The review outcomes distinguish what is already protected—such as one-winner approve/decline behavior—from what remains a documented limitation.

## Known limitations and next steps

- **Possession of the private link authorizes a client decision.** This is a deliberate no-login capability-link model for the MVP. It is not email-verified identity. High-value agreements should add client authentication, one-time codes, link expiry and email notifications.
- **No email delivery.** The freelancer copies the generated private link and sends it through an existing channel. The complete link is shown only when generated because the database stores only its hash.
- **Additive scope changes only.** Scope reductions, negative adjustments, credits and direct corrections to a locked baseline need a more advanced amendment model.
- **One freelancer per project.** Team roles, firm accounts, multiple collaborators and client organizations are not implemented.
- **INR presentation.** Money is stored in exact integer paise and the current UI formats INR. Multi-currency projects would require an explicit per-project currency.
- **No actual payments, invoicing, e-signatures or contract storage.** Approval records intent and updated agreement values; it is not a legally qualified electronic signature.
- **No attachments or real-time updates.** The freelancer refreshes or revisits the project after a client decision. Polling, websockets or notifications could be added later.
- **Client note visibility.** Decision notes are visible to both sides and included in the portal. Private freelancer-only notes are intentionally excluded.
- **Audit retention.** The API currently returns the 50 most recent activity events. Production systems should add pagination and tamper-evident retention.
- **Decision and audit are separate writes.** The conditional decision update is atomic, but recording its audit event is a following insert rather than a multi-document transaction. A very rare database failure between those writes could leave the decision recorded without its audit row. A replica-set transaction would close that gap for stricter environments.
- **Unresolved race: pending edit versus client approval.** `updateChange` checks that a request is pending and later calls `change.save()` without carrying `status: "pending"` into the write predicate. Code0 identified a sequence in which an approval wins first but an in-flight edit then changes the now-approved title or amounts. The atomic decision test does not cover this edit/decision race. The fix should use a conditional write across the change and parent-project state, with a concurrent regression test.
- **Unresolved race: archive or link revocation versus in-flight mutations.** Project/token state is read before later writes. An in-flight change creation, edit, withdrawal or portal decision may therefore commit after the project is archived or its link is disabled or rotated. The current tests cover only sequential archive/revocation checks.
- **Unresolved race: concurrent share operations.** Share helpers validate state in a separate read and then call `updateShare`, whose write filter includes only the project and owner. Concurrent enable/enable, enable/archive, rotate/disable or rotate/archive operations can overwrite newer lifecycle state. Conditional filters or optimistic versioning are needed.
- **Known development-secret fallback.** Production refuses to start without `JWT_SECRET`, but development mode falls back to a public local secret. That is acceptable only on an isolated developer machine. A safer configuration would require an explicit secret in every environment.
- **Portal accessibility and recovery follow-ups.** Code0’s component review identified generic labels when several requests are pending, no synchronous pre-render submission guard, a background refetch error that can replace already-successful portal data, missing confirmation of the new total in the success announcement, mobile action order that differs from DOM order, and no `PortalPage` component test. These are documented recommendations rather than completed edits.
- **Ownership regression-test gap.** Existing integration coverage checks a stranger against project listing/reading, change creation and archive, but does not explicitly test denied draft-baseline edits, share lifecycle operations, change listing, pending edits or withdrawal. Adding an owner-isolation test that also asserts persisted state remains a priority.
- **Public demo state is mutable.** Anyone using the documented demo credentials can change that account. Reseed the demonstration before recording a final walkthrough.
- **Single-process deployment target.** The architecture suits one managed Node service and an Atlas database. It does not include queues, microservices or horizontal coordination because the MVP does not need them.

## Submission checklist

- [ ] Push the project to a **public** GitHub repository.
- [ ] Deploy the production build and add the live URL to this README.
- [ ] Confirm the public repository contains no `.env`, connection string, JWT secret or real client data.
- [ ] Test the deployed demo account and both private portal links.
- [ ] Run `npm test` and `npm run test:e2e`.
- [x] Complete five genuine Code0 review entries in the development log and summarize them above.
- [ ] Replace the repository and demonstration placeholders in this README.
- [ ] Review the screenshots or record a short replacement walkthrough after deployment.
- [ ] Be ready to explain any file, the agreement invariant, owner scoping, share-token hashing, the atomic decision update and the test evidence.
- [ ] Submit the public repository and live demonstration links before the 72-hour deadline.
