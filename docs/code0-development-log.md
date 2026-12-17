# Code0 Development Log

This is the evidence worksheet for the ScopeGuard intern assessment. The employer requires **3–5 real development activities** completed with the Frigga **Code0 VS Code extension**.

## Integrity rules

- Run each activity in Code0 inside VS Code against this repository.
- Record what Code0 actually suggested, including when it was incomplete or wrong.
- Verify every accepted change yourself with tests, direct API calls, database inspection or browser checks.
- Never describe help from another assistant as Code0 usage.
- Never invent prompts, screenshots, results or development bugs.
- Do not send `.env`, database URIs, JWT secrets, passwords or real client information to Code0.
- A completed activity may result in code, a test, a refactor, a rejected suggestion or a deeper understanding. The employer explicitly includes understanding, debugging, refactoring and testing.

For the final submission, complete at least three entries and remove or clearly archive unused templates. Screenshots are optional; if included, save only real, sanitized screenshots.

## Activity 1 — Data model review

**Goal:** Ask Code0 to challenge the storage model before treating it as final.

**Relevant files**

- `server/src/models/project.model.js`
- `server/src/models/change-request.model.js`
- `server/src/models/audit-event.model.js`
- `server/src/services/agreement.service.js`

**Prompt used in Code0**

```text
Review ScopeGuard's data model as a senior reviewer. The key rules are: original project terms are editable only in draft and lock when sharing starts; change requests start pending and become approved, declined or withdrawn; only approved requests contribute to revised minutes and fees; money is stored as integer paise and time as integer minutes; every project has one owner; the client portal uses a hashed capability token. Read the listed models and agreement service. Identify missing constraints, indexes or data-integrity risks. Explain each finding first; do not edit files yet.
```

**What Code0 actually suggested**

<!-- Fill from the real session. List each relevant suggestion or say that it confirmed a design. -->

**What I accepted, changed or rejected, and why**

<!-- Explain your own reasoning. -->

**Independent verification**

<!-- Include the checks you ran, e.g. npm run test:server and inspection of the derived-total tests. -->

**Final outcome and evidence**

<!-- Link the commit, changed file or test. If no code changed, explain what you understood or verified. -->

---

## Activity 2 — Reviewing freelancer ownership and request states

**Goal:** Use Code0 to look for authorization or state-transition gaps in the API.

**Relevant files**

- `server/src/middleware/auth.js`
- `server/src/modules/projects/project.service.js`
- `server/src/modules/changes/change.service.js`
- `server/tests/workflow.test.js`

**Prompt used in Code0**

```text
Trace authorization and state transitions for ScopeGuard. A freelancer must only read or modify projects they own. Only the owner can edit a draft baseline, share, archive, create a change request, or edit/withdraw a pending request. Final requests cannot be edited. Check the listed middleware, services and integration tests. For each possible bypass, describe the exact request sequence. If existing code prevents it, point to the condition and test. Do not modify code until we review the findings.
```

**What Code0 actually suggested**

<!-- Fill from the real session. -->

**What I accepted, changed or rejected, and why**

<!-- Fill from your review. -->

**Independent verification**

<!-- Run npm run test:server. Optionally add or manually exercise a new bypass case. Record actual output. -->

**Final outcome and evidence**

<!-- Commit/test link and result. -->

---

## Activity 3 — Reasoning about a concurrent client decision

**Goal:** Ask Code0 to analyze a double approval or competing approve/decline requests.

**Relevant files**

- `server/src/modules/portal/portal.service.js`
- `server/tests/workflow.test.js` — “accepts only one decision when two clients approve concurrently”

**Prompt used in Code0**

```text
Trace two concurrent POST requests to the ScopeGuard client decision endpoint for the same pending change: one approves and one declines. The intended rules are that exactly one decision persists, the other gets 409 ALREADY_DECIDED, the revised total counts the change at most once, and only one decision audit event is written. Review the conditional MongoDB update and the surrounding service. Explain the race, whether the filter prevents it, and any remaining edge cases. Do not edit yet.
```

**What Code0 actually suggested**

<!-- Fill from the real session. -->

**What I accepted, changed or rejected, and why**

<!-- Explain the conditional update and any follow-up you chose. -->

**Independent verification**

<!-- Run npm run test:server and/or npm run test:e2e. State the actual observed results. -->

**Final outcome and evidence**

<!-- Commit/test link and outcome. -->

---

## Activity 4 — Reviewing the React client decision panel

**Goal:** Use Code0 on a real component-development or accessibility task.

**Relevant files**

- `client/src/pages/PortalPage.jsx`
- `client/src/components/AgreementMetrics.jsx`
- `client/src/styles.css`

**Prompt used in Code0**

```text
Review ScopeGuard's React client decision panel in PortalPage.jsx. It shows pending change requests, an optional note, and Approve/Decline buttons. The client can decide each request only once. Loading and error messages must be announced accessibly, buttons must prevent duplicate submission, and the revised total must never include pending requests. Check the current component and agreement metrics. Suggest the smallest useful improvements and explain the user impact before editing.
```

**What Code0 actually suggested**

<!-- Fill from the real session. -->

**What I accepted, changed or rejected, and why**

<!-- If Code0 proposed a diff, list what you changed after reviewing it. -->

**Independent verification**

<!-- Run npm run test:client, npm run build and npm run test:e2e. Check the actual browser UI, including mobile if relevant. -->

**Final outcome and evidence**

<!-- Commit/screenshot/test link. -->

---

## Activity 5 — Refactoring or closing a test gap

**Goal:** Use Code0 for a maintainability or testing improvement after the main flow works.

**Relevant files**

- `client/src/pages/ProjectPage.jsx`
- `client/src/components/AgreementMetrics.test.jsx`
- `server/tests/agreement.test.js`
- `server/tests/workflow.test.js`

**Prompt used in Code0**

```text
Act as a test and maintainability reviewer. Read the listed files and the rules in README.md. Identify either (a) duplicated UI code that can be extracted without changing behavior, or (b) important business-rule test gaps. Prioritize a small improvement that can be verified in one session. Explain the risk and proposed change before editing. Do not add cosmetic tests that only assert implementation details.
```

**What Code0 actually suggested**

<!-- Fill from the real session. -->

**What I accepted, changed or rejected, and why**

<!-- Explain your decision. -->

**Independent verification**

<!-- Run the relevant suites and build. Record before/after when useful. -->

**Final outcome and evidence**

<!-- Commit/test link. -->

---

## Final summary for README

Complete this table only after the entries above are real and verified.

| # | Development activity | How Code0 helped | What I independently verified | Final outcome |
|---:|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |
| 5 | | | | |

## Interview walkthrough

For each completed activity, be ready to answer without reading:

1. What problem were you solving?
2. What context did you give Code0?
3. What did it propose?
4. Which part did you accept, modify or reject, and why?
5. Which check proved the final behavior?
6. Where is the resulting code or test?
