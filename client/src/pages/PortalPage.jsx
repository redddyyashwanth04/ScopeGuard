import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  CheckCircle2,
  Clock3,
  FileText,
  LockKeyhole,
  ShieldCheck,
  X,
  XCircle
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client.js";
import { AgreementMetrics } from "../components/AgreementMetrics.jsx";
import { Logo } from "../components/Logo.jsx";
import { PageLoader } from "../components/PageLoader.jsx";
import {
  formatDate,
  formatDateTime,
  formatDuration,
  formatMoney
} from "../lib/format.js";

function RequestAmounts({ request }) {
  return (
    <div className="portal-request__amounts">
      <span>
        <small>Additional time</small>
        <strong>+ {formatDuration(request.additionalMinutes)}</strong>
      </span>
      <span>
        <small>Additional fee</small>
        <strong>+ {formatMoney(request.additionalFeePaise)}</strong>
      </span>
    </div>
  );
}

function PendingRequest({ request, token, onDecided }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function decide(decision) {
    const verb = decision === "approved" ? "approve" : "decline";
    if (!window.confirm(`${verb[0].toUpperCase()}${verb.slice(1)} “${request.title}”? This decision is final.`)) {
      return;
    }
    setBusy(decision);
    setError("");
    try {
      const result = await api.portal.decide(token, request.id, { decision, note });
      await onDecided(result, decision);
    } catch (failure) {
      setError(failure.message);
      setBusy("");
    }
  }

  return (
    <article className="portal-request portal-request--pending">
      <div className="portal-request__top">
        <span className="portal-request__number">Awaiting your decision</span>
        <span className="portal-request__date">Requested {formatDate(request.createdAt)}</span>
      </div>
      <h3>{request.title}</h3>
      <p>{request.description}</p>
      <RequestAmounts request={request} />

      <div className="decision-panel">
        <label className="field">
          <span>Add a note <small>optional</small></span>
          <textarea
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={500}
            placeholder="e.g. Approved for the revised launch date…"
          />
        </label>
        {error && <div className="form-alert" role="alert">{error}</div>}
        <div className="decision-panel__actions">
          <button
            className="button button--decline"
            type="button"
            disabled={Boolean(busy)}
            onClick={() => decide("declined")}
          >
            <X size={17} />
            {busy === "declined" ? "Declining…" : "Decline request"}
          </button>
          <button
            className="button button--approve"
            type="button"
            disabled={Boolean(busy)}
            onClick={() => decide("approved")}
          >
            <Check size={17} />
            {busy === "approved" ? "Approving…" : "Approve request"}
          </button>
        </div>
        <p className="decision-panel__hint">Your decision is final. Only approved requests change the revised agreement.</p>
      </div>
    </article>
  );
}

function DecidedRequest({ request, clientName }) {
  const approved = request.status === "approved";
  return (
    <article className={`portal-request portal-request--${request.status}`}>
      <div className="portal-request__top">
        <span className={`decision-seal ${approved ? "is-approved" : "is-declined"}`}>
          {approved ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
          {approved ? "Approved" : "Declined"}
        </span>
        <span className="portal-request__date">{formatDateTime(request.decidedAt)}</span>
      </div>
      <h3>{request.title}</h3>
      <p>{request.description}</p>
      <RequestAmounts request={request} />
      {request.decisionNote && (
        <blockquote className="portal-note">
          <small>Note from {clientName}</small>
          “{request.decisionNote}”
        </blockquote>
      )}
    </article>
  );
}

export function PortalPage() {
  const { token } = useParams();
  const queryClient = useQueryClient();
  const [flash, setFlash] = useState("");
  const query = useQuery({
    queryKey: ["portal", token],
    queryFn: async () => (await api.portal.get(token)).portal,
    retry: false
  });

  async function handleDecided(result, decision) {
    queryClient.setQueryData(["portal", token], (current) => {
      if (!current) return current;
      const updatedRequests = current.changeRequests.map((request) =>
        request.id === result.change.id ? result.change : request
      );
      return { ...current, agreement: result.agreement, changeRequests: updatedRequests };
    });
    setFlash(
      decision === "approved"
        ? "Approved. The revised agreement has been updated."
        : "Declined. The revised agreement has not changed."
    );
    await queryClient.invalidateQueries({ queryKey: ["portal", token] });
  }

  if (query.isLoading) {
    return (
      <div className="portal-shell">
        <header className="portal-nav"><Logo /></header>
        <PageLoader label="Opening your private review…" />
      </div>
    );
  }

  if (query.error) {
    return (
      <div className="portal-unavailable">
        <Logo to="/login" />
        <span className="portal-unavailable__icon"><LockKeyhole size={28} /></span>
        <span className="eyebrow">Private client link</span>
        <h1>This link isn’t available.</h1>
        <p>{query.error.message || "It may have been disabled or replaced by the freelancer."}</p>
        <p>Ask the person who sent it to share a current link.</p>
      </div>
    );
  }

  const { freelancer, project, agreement, changeRequests } = query.data;
  const pending = changeRequests.filter((request) => request.status === "pending");
  const decided = changeRequests.filter((request) => request.status !== "pending");

  return (
    <div className="portal-shell">
      <header className="portal-nav">
        <Logo to="/login" />
        <span className="portal-nav__privacy"><ShieldCheck size={15} /> Private client review</span>
      </header>

      <main className="portal-main">
        <section className="portal-hero">
          <div>
            <span className="eyebrow">Scope review · Prepared for {project.clientName}</span>
            <h1>{project.title}</h1>
            <p>
              {freelancer.name} has recorded the original agreement and any requested changes below. Your decisions are added to the activity trail.
            </p>
          </div>
          <div className="portal-hero__stamp">
            <span>Shared by</span>
            <strong>{freelancer.name}</strong>
            <small>via ScopeGuard</small>
          </div>
        </section>

        {flash && (
          <div className="success-banner success-banner--portal" role="status">
            <CheckCircle2 size={17} />
            <span>{flash}</span>
            <button type="button" aria-label="Dismiss message" onClick={() => setFlash("")}>×</button>
          </div>
        )}

        <AgreementMetrics summary={agreement} />

        <div className="portal-grid">
          <div className="portal-primary">
            <section className="portal-section">
              <div className="portal-section__heading">
                <div>
                  <span className="eyebrow">Needs your attention</span>
                  <h2>Pending requests</h2>
                </div>
                <span className={`count-chip ${pending.length ? "count-chip--amber" : ""}`}>
                  {pending.length} {pending.length === 1 ? "request" : "requests"}
                </span>
              </div>

              {pending.length === 0 ? (
                <div className="portal-clear">
                  <span><CheckCircle2 size={25} /></span>
                  <div>
                    <h3>You’re all caught up.</h3>
                    <p>There are no change requests waiting for your decision.</p>
                  </div>
                </div>
              ) : (
                <div className="portal-request-list">
                  {pending.map((request) => (
                    <PendingRequest
                      key={request.id}
                      request={request}
                      token={token}
                      onDecided={handleDecided}
                    />
                  ))}
                </div>
              )}
            </section>

            {decided.length > 0 && (
              <section className="portal-section">
                <div className="portal-section__heading">
                  <div>
                    <span className="eyebrow">On the record</span>
                    <h2>Decision history</h2>
                  </div>
                </div>
                <div className="portal-request-list">
                  {decided.map((request) => (
                    <DecidedRequest key={request.id} request={request} clientName={project.clientName} />
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="portal-aside">
            <section className="content-card portal-scope">
              <div className="content-card__head">
                <div>
                  <span className="eyebrow">The starting point</span>
                  <h2>Original agreement</h2>
                </div>
                <FileText size={19} />
              </div>
              <p className="scope-copy">{project.scopeSummary}</p>
              <div className="scope-numbers">
                <span><small>Original time</small><strong>{formatDuration(agreement.original.minutes)}</strong></span>
                <span><small>Original fee</small><strong>{formatMoney(agreement.original.feePaise)}</strong></span>
              </div>
              <div className="locked-note">
                <LockKeyhole size={15} />
                <span>This baseline was locked when the agreement was shared.</span>
              </div>
            </section>

            <section className="portal-rule-card">
              <span className="portal-rule-card__icon"><Clock3 size={19} /></span>
              <h3>How the numbers work</h3>
              <p>Approved requests are added to the original agreement. Pending and declined requests never change the revised totals.</p>
            </section>
          </aside>
        </div>
      </main>

      <footer className="portal-footer">
        <Logo to="/login" />
        <p>Clear changes. Explicit decisions. One shared record.</p>
        <span>This private page shows only this agreement.</span>
      </footer>
    </div>
  );
}
