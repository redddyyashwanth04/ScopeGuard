# Code0 Development Log

This log records five real conversations with the **Code0 VS Code extension** from Frigga. The source is the Code0 conversation transcript supplied by the project owner for documentation.

## Scope and evidence notes

- Code0 was used as a reviewer and reasoning partner: understanding the application, tracing authorization and state transitions, analyzing a race condition, reviewing a React component, and identifying test gaps.
- These sessions were **review-only**. Code0 reported that no files were edited in any of the five sessions, and this log does not claim otherwise.
- The findings below are Code0's actual reported results, summarized without inventing code changes. Where a finding was a recommendation, it is recorded as a future improvement rather than completed work.
- After receiving the transcript, the current source and tests were inspected again and the automated suites were rerun. Those checks are recorded separately from what Code0 reported.
- The original transcript remains the evidence source. This log preserves the actual prompts, the substance of Code0's contribution, the decision taken and the verified outcome.

## Activity 1 — Understand the project and investigate local startup

**Goal:** Understand the repository, its architecture and how to run it locally.

**Relevant areas inspected by Code0:** repository structure, README, package scripts, environment requirements, client/server entry points, ports and local database availability.

**Prompt used**

```text
understand the project and steps to start it
```

Follow-up request:

```text
start the application
```

**What Code0 contributed**

- Identified ScopeGuard as a React/Vite + Express + MongoDB MERN application.
- Explained the core invariant: original agreement plus approved changes equals the revised agreement; pending, declined and withdrawn requests do not affect it.
- Traced the main workflow from draft agreement → locked baseline and private client link → pending request → client decision → audit trail.
- Listed the main technologies and the development/production port behavior.
- Found that the session environment had dependencies installed but no `.env`, no running MongoDB service and no Docker engine available initially.
- Explained the local startup sequence using MongoDB/Atlas, `.env`, seeding, development mode and a production-style build.

**What happened during the startup attempt**

Code0 attempted to start a local MongoDB instance and the application. Docker Desktop was not initially running, and after it was launched, Code0's sandbox could not access Docker's named pipe or complete desktop automation. Code0 therefore did **not** finish starting the application.

Code0 reported that no repository files were changed.

**Independent verification during documentation review**

- Compared the architecture and workflow explanation with `README.md`, `package.json`, the client/server package scripts, the environment loader and the server entry point.
- Confirmed the documented development command starts Vite and Express through the root workspace script, while the production command lets Express serve the built React client and API.
- Reran the automated suite on the current repository: 14 backend tests and 8 frontend tests passed.

**Final outcome**

The session improved my understanding of the architecture and produced a clear startup sequence. The environment-specific launch failure was recorded honestly and was not presented as an application defect. The local documentation already provides the normal startup path.

---

## Activity 2 — Authorization and state-transition review

**Goal:** Look for ownership or state-transition bypasses in projects, sharing and change requests.

**Relevant files**

- `server/src/middleware/auth.js`
- `server/src/modules/projects/project.service.js`
- `server/src/modules/changes/change.service.js`
- `server/tests/workflow.test.js`

**Prompt used**

```text
Trace authorization and state transitions for ScopeGuard. A freelancer must only read or modify projects they own. Only the owner can edit a draft baseline, share, archive, create a change request, or edit/withdraw a pending request. Final requests cannot be edited. Check the listed middleware, services and integration tests. For each possible bypass, describe the exact request sequence. If existing code prevents it, point to the condition and test. Do not modify code until we review the findings.
```

**What Code0 found**

Code0 reported that the normal sequential owner checks were strong and found no direct cross-owner IDOR in the project or change routes. It then found real time-of-check/time-of-use gaps:

1. **High risk — pending edit racing with client approval.**
   `updateChange` reads a pending request, checks the state in memory and later calls `change.save()`. `save()` updates by document identity rather than repeating `status: "pending"` in the write predicate. If the client approves between the check and save, the freelancer's in-flight edit can still modify the newly approved title or fee, changing amounts the client did not approve.

2. **Medium risk — archive or link revocation does not fence in-flight writes.**
   Project/token state is read before later writes. Concurrent create/edit/withdraw versus archive, or a client decision versus disable/rotate/archive, may commit using the earlier state.

3. **Medium risk — concurrent share operations use stale reads and unconditional writes.**
   `updateShare` filters only by project identity and owner. Enable versus archive, rotate versus disable, concurrent enables, or rotate versus archive can overwrite newer lifecycle state.

4. **Configuration bypass — known development JWT fallback.**
   Development mode falls back to a public secret when `JWT_SECRET` is missing. Production refuses to start without a real secret, but a network-accessible development instance using the fallback would be unsafe.

Code0 also listed test gaps:

- concurrent PATCH versus approve/decline;
- change/project mutations versus archive, disable or rotate;
- concurrent share operations;
- stranger attempts for baseline editing, share operations, change listing/editing/withdrawing;
- mass-assignment attempts;
- final-state mutation attempts;
- authentication with no configured JWT secret.

Code0 reported that it did not modify files and reviewed tests statically rather than running them in that session.

**Decision**

I accepted the findings as valid risks. They were not treated as fixed by this review. The production services were not changed during the Code0 session.

**Independent verification during documentation review**

- Confirmed `updateChange` performs its pending check before `await change.save()`, without a conditional status filter on the save.
- Confirmed `createChange` creates the change only after a separate project read, so an archive can interleave.
- Confirmed `updateShare` writes with `{ _id, owner }` after separate state checks.
- Confirmed the development JWT fallback exists in `server/src/config/env.js`; production requires `JWT_SECRET`.
- Inspected `server/tests/workflow.test.js`: existing concurrency coverage tests approve versus decline, while archive and final-state mutation tests are sequential.
- Reran the backend suite: 14 tests passed. Passing tests confirm current covered behavior; they do not eliminate the identified race scenarios.

**Final outcome**

This review produced concrete, reproducible concurrency risks and a prioritized test list. The risks are documented in the README under **Known limitations and next steps** rather than claimed as resolved. No source or test files were changed in the Code0 session.

---

## Activity 3 — Trace competing client decisions

**Goal:** Determine whether simultaneous approve/decline calls could both persist or count a change twice.

**Relevant files**

- `server/src/modules/portal/portal.service.js`
- `server/tests/workflow.test.js`

**Prompt used**

```text
Trace two concurrent POST requests to the ScopeGuard client decision endpoint for the same pending change: one approves and one declines. The intended rules are that exactly one decision persists, the other gets 409 ALREADY_DECIDED, the revised total counts the change at most once, and only one decision audit event is written. Review the conditional MongoDB update and the surrounding service. Explain the race, whether the filter prevents it, and any remaining edge cases. Do not edit yet.
```

**What Code0 contributed**

Code0 traced both requests through `findSharedProject` to:

```js
ChangeRequest.findOneAndUpdate(
  { _id: changeId, project: project._id, status: "pending" },
  { $set: { status: decision, decisionNote: input.note, decidedAt: new Date() } },
  { returnDocument: "after", runValidators: true }
)
```

It explained that MongoDB checks the filter and applies the update atomically on the matched document:

- the first request changes `pending` to its final status;
- the second request no longer matches `status: "pending"`;
- the loser receives `409 ALREADY_DECIDED`;
- only the winner reaches audit recording;
- revised totals are derived from the persisted record, so no separate counter can be incremented twice.

Code0 also identified remaining edge cases:

- decision update and audit insert are separate writes, so a crash between them can leave a decision without its audit row;
- an in-flight decision can outlive archive, link disable or rotation because parent/token state is not part of the change update predicate;
- a concurrent freelancer edit can modify an approved request because its save is not conditional;
- withdrawal versus decision uses a similar atomic pending filter and is serialized;
- failover durability depends on deployment write concern.

Code0 reported no files changed.

**Decision**

I accepted the explanation for the specific approve-versus-decline race and retained the conditional update. I also accepted the remaining edge cases as unresolved follow-ups.

**Independent verification during documentation review**

- Inspected the conditional filter in `portal.service.js` and confirmed `status: "pending"` is part of the same operation that sets the final status.
- Inspected the concurrency integration test in `workflow.test.js`. It sends approve and decline concurrently and checks that statuses are `[200, 409]`, the loser gets `ALREADY_DECIDED`, totals match the winner once, and exactly one decision audit event exists.
- Reran the backend suite: 14 tests passed.
- Confirmed the parent-project/token state is checked before the change update rather than inside its predicate.

**Final outcome**

The intended approve-versus-decline race is correctly handled and tested. The broader concurrency and audit-durability limitations remain explicitly documented. No files were changed in the Code0 session.

---

## Activity 4 — Review the React client decision panel

**Goal:** Review accessibility, duplicate-submission protection and state behavior in the client portal.

**Relevant files**

- `client/src/pages/PortalPage.jsx`
- `client/src/components/AgreementMetrics.jsx`
- `client/src/components/PageLoader.jsx`
- `client/src/styles.css`
- existing React tests

**Prompt used**

```text
Review ScopeGuard's React client decision panel in PortalPage.jsx. It shows pending change requests, an optional note, and Approve/Decline buttons. The client can decide each request only once. Loading and error messages must be announced accessibly, buttons must prevent duplicate submission, and the revised total must never include pending requests. Check the current component and agreement metrics. Suggest the smallest useful improvements and explain the user impact before editing.
```

**What Code0 found**

Code0 first identified protections already present:

- page loading uses `role="status"` and `aria-live="polite"`;
- per-request errors use `role="alert"`;
- both decision buttons are disabled while a request is in flight;
- the portal renders server-calculated totals and never adds pending amounts to revised totals;
- success is announced through a live banner;
- agreement-metric tests already verify that pending amounts are separate.

It then proposed smaller improvements:

1. Include the request title in each note field and button accessible name so repeated controls are distinguishable.
2. Add a persistent live busy message and `aria-busy`, disable the note during submission and keep focus behavior predictable.
3. Add a synchronous in-flight guard for synthetic or queued clicks before React renders the disabled state.
4. Add `role="alert"` to the full-page unavailable-link view.
5. Preserve already-successful portal data if a background refetch fails. The current success handler invalidates the query and the page can render the full error view when `query.error` becomes truthy.
6. Include the new revised total in the success announcement, focus the banner or otherwise manage focus when the pending card disappears, and refresh on conflict responses.
7. Correct the mobile `column-reverse` action order so DOM and visual keyboard order match.
8. Add PortalPage component tests for accessible states, rapid activations, background-refetch recovery, distinct control names and conflict refresh behavior.

Code0 reported that it did not edit files.

**Decision**

I accepted the review as a prioritized component backlog. No frontend code was changed during the Code0 session; the improvements remain follow-ups rather than completed work.

**Independent verification during documentation review**

- Inspected `PendingRequest` in `PortalPage.jsx`: the note label and approve/decline button names do not include the request title.
- Confirmed the buttons use `disabled={Boolean(busy)}`, while the textarea is not disabled and there is no separate synchronous ref guard.
- Confirmed no `aria-busy` or persistent busy status is currently present in the decision panel.
- Confirmed `if (query.error)` renders the unavailable-link screen without checking whether cached portal data already exists.
- Confirmed the mobile CSS uses `flex-direction: column-reverse` while DOM order is decline then approve.
- Inspected the component tests: coverage exists for conversion helpers and `AgreementMetrics`, but not for `PortalPage`.
- Reran the frontend suite: 2 test files and 8 tests passed.

**Final outcome**

The review produced concrete accessibility and state-recovery improvements with user impact. The existing tests verify the total-display rule but do not cover the portal interaction gaps. No files were changed in the Code0 session.

---

## Activity 5 — Identify the best test or maintainability improvement

**Goal:** Choose one small, valuable follow-up rather than a cosmetic refactor.

**Relevant files**

- `client/src/pages/PortalPage.jsx`
- `client/src/pages/ProjectPage.jsx`
- `README.md`
- `server/tests/workflow.test.js`
- React and backend test files

**Prompt used**

```text
Act as a test and maintainability reviewer. Read the listed files and the rules in README.md. Identify either (a) duplicated UI code that can be extracted without changing behavior, or (b) important business-rule test gaps. Prioritize a small improvement that can be verified in one session. Explain the risk and proposed change before editing. Do not add cosmetic tests that only assert implementation details.
```

**What Code0 contributed**

Code0 considered duplication between the portal/project amount display and between the new-project/baseline forms, but did not prioritize those changes because they offered little regression value or risked changing validation and accessibility details.

It recommended closing an ownership integration-test gap instead:

1. Create owner and stranger accounts.
2. Owner creates a draft project.
3. Stranger attempts to PATCH the draft baseline and enable/rotate/disable sharing; each should return `404`.
4. Confirm the stored project retains its original title, fee, draft status and unshared state.
5. Owner activates the project and adds a pending request.
6. Stranger attempts to list changes and PATCH or DELETE the pending change; each should return `404`.
7. Confirm the stored request remains pending with original values and that no update/withdraw audit event was recorded.

Code0 emphasized asserting persisted state, not only HTTP status codes, so the test protects the security rule rather than implementation details.

Code0 reported no files edited and no test added in that session.

**Decision**

I accepted the recommendation as the highest-value next test to add. It was not claimed as implemented.

**Independent verification during documentation review**

- Inspected the existing ownership test in `workflow.test.js`.
- Confirmed the stranger is currently tested against project list, project read, change creation and project archive.
- Confirmed the test does not yet explicitly attempt draft baseline PATCH, share enable/rotate/disable, change listing, pending change edit or pending change withdrawal.
- Reran the backend suite: 14 tests passed. This confirms the covered cases, while the additional denied operations remain a regression-test gap.

**Final outcome**

The session selected a focused, high-value security regression test and rejected lower-value presentation refactors. Neither production code nor tests were changed during the Code0 session. The gap is documented in the README’s known limitations.

## Summary

| # | Activity | Code0 contribution | Independent verification | Outcome |
|---:|---|---|---|---|
| 1 | Project understanding and startup investigation | Explained architecture, workflow and startup path; diagnosed missing local database configuration | Compared with README/config/scripts and reran tests | Startup path clarified; sandbox launch failed and was reported honestly; no files changed |
| 2 | Authorization and state review | Found sequential ownership checks plus race conditions in edit/archive/share operations and a development JWT fallback | Traced code and tests; backend suite passed 14 tests | Valid unresolved risks documented; no code changed |
| 3 | Concurrent decision trace | Explained atomic approve/decline winner and remaining audit, revocation, edit and durability edges | Inspected conditional update and concurrency test; backend suite passed | Core decision-versus-decision protection confirmed; no files changed |
| 4 | React decision-panel review | Identified accessibility, duplicate-submit, refetch-error, focus-order and missing test improvements | Inspected component, CSS and tests; frontend suite passed 8 tests | Prioritized backlog documented; no files changed |
| 5 | Test/maintainability review | Recommended a persisted-state ownership isolation integration test | Inspected existing stranger test coverage; backend suite passed | High-value test gap accepted as future work; no files changed |

## What I can explain in an interview

- Why the approval-versus-approval/decline endpoint is protected by an atomic conditional update.
- Why the separate pending-edit and archive/share races are still unsafe even though the existing suite passes.
- Why the current portal retains strong basic loading/error roles and server-derived totals, but still needs request-specific accessible names, synchronous duplicate protection and better refetch-error handling.
- Why an integration test should assert persisted project/change state and absence of audit events, not only response codes.
- Which findings were Code0 analysis, which were independently checked against current code/tests and which were not implemented.
