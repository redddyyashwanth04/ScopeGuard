import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Edit3,
  FilePenLine,
  FileText,
  History,
  Link2,
  Link2Off,
  LockKeyhole,
  Plus,
  RefreshCw,
  Share2,
  Trash2,
  UserRound
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { ApiClientError, api } from "../api/client.js";
import { AgreementMetrics } from "../components/AgreementMetrics.jsx";
import { ErrorPanel } from "../components/ErrorPanel.jsx";
import { Modal } from "../components/Modal.jsx";
import { PageLoader } from "../components/PageLoader.jsx";
import { StatusPill } from "../components/StatusPill.jsx";
import {
  formatDate,
  formatDateTime,
  formatDuration,
  formatMoney,
  hoursToMinutes,
  minutesToHoursInput,
  paiseToRupeesInput,
  rupeesToPaise
} from "../lib/format.js";

const activityLabels = {
  "project.created": "created the original agreement",
  "project.baseline_updated": "updated the draft baseline",
  "project.activated_and_shared": "locked the baseline and enabled the client link",
  "project.share_enabled": "enabled the client link",
  "project.share_rotated": "replaced the client link",
  "project.share_disabled": "disabled the client link",
  "project.archived": "archived the agreement",
  "change.created": "recorded a new change request",
  "change.updated": "updated a pending change request",
  "change.withdrawn": "withdrew a change request",
  "change.approved": "approved a change request",
  "change.declined": "declined a change request"
};

const activityIcons = {
  "project.created": FileText,
  "project.baseline_updated": FilePenLine,
  "project.activated_and_shared": LockKeyhole,
  "project.share_enabled": Link2,
  "project.share_rotated": RefreshCw,
  "project.share_disabled": Link2Off,
  "project.archived": Archive,
  "change.created": Plus,
  "change.updated": Edit3,
  "change.withdrawn": Trash2,
  "change.approved": CheckCircle2,
  "change.declined": Clock3
};

function Field({ label, error, hint, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <span className="field__hint">{hint}</span>}
      {error && <small className="field__error">{error}</small>}
    </label>
  );
}

function BaselineModal({ project, onClose, onSave }) {
  const [fields, setFields] = useState({
    title: project.title,
    clientName: project.clientName,
    scopeSummary: project.scopeSummary,
    originalHours: minutesToHoursInput(project.originalMinutes),
    originalRupees: paiseToRupeesInput(project.originalFeePaise)
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  function update(field, value) {
    setFields((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError("");
  }

  async function submit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (fields.title.trim().length < 2) nextErrors.title = "Enter a project title.";
    if (fields.clientName.trim().length < 2) nextErrors.clientName = "Enter a client name.";
    if (fields.scopeSummary.trim().length < 10) nextErrors.scopeSummary = "Describe at least one clear deliverable.";
    const minutes = hoursToMinutes(fields.originalHours);
    if (!Number.isFinite(minutes) || minutes < 15) {
      nextErrors.originalHours = "Use quarter-hour steps with a minimum of 0.25.";
    }
    const paise = rupeesToPaise(fields.originalRupees);
    if (!Number.isFinite(paise)) nextErrors.originalRupees = "Enter a valid rupee amount.";
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      await onSave({
        title: fields.title,
        clientName: fields.clientName,
        scopeSummary: fields.scopeSummary,
        originalMinutes: minutes,
        originalFeePaise: paise
      });
    } catch (error) {
      if (error instanceof ApiClientError && error.fields) setErrors(error.fields);
      setFormError(error.message);
      setSaving(false);
    }
  }

  return (
    <Modal open title="Edit draft baseline" eyebrow="Private draft" onClose={onClose} size="lg">
      <form className="form-stack" onSubmit={submit} noValidate>
        <div className="field-row">
          <Field label="Project title" error={errors.title}>
            <input value={fields.title} onChange={(event) => update("title", event.target.value)} />
          </Field>
          <Field label="Client or business" error={errors.clientName}>
            <input value={fields.clientName} onChange={(event) => update("clientName", event.target.value)} />
          </Field>
        </div>
        <Field label="Agreed scope" error={errors.scopeSummary}>
          <textarea rows={5} value={fields.scopeSummary} onChange={(event) => update("scopeSummary", event.target.value)} />
        </Field>
        <div className="field-row">
          <Field label="Original estimate" error={errors.originalHours} hint="Hours in quarter-hour steps">
            <span className="input-affix">
              <input inputMode="decimal" value={fields.originalHours} onChange={(event) => update("originalHours", event.target.value)} />
              <span>hours</span>
            </span>
          </Field>
          <Field label="Original fee" error={errors.originalRupees} hint="Inc. GST or other notes can stay in scope">
            <span className="input-affix">
              <span>₹</span>
              <input inputMode="decimal" value={fields.originalRupees} onChange={(event) => update("originalRupees", event.target.value)} />
              <span>INR</span>
            </span>
          </Field>
        </div>
        {formError && <div className="form-alert">{formError}</div>}
        <div className="modal__actions">
          <button className="button button--ghost" type="button" onClick={onClose}>Cancel</button>
          <button className="button button--primary" type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save baseline"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ChangeModal({ change, onClose, onSave }) {
  const editing = Boolean(change);
  const [fields, setFields] = useState({
    title: change?.title || "",
    description: change?.description || "",
    hours: change ? minutesToHoursInput(change.additionalMinutes) : "2",
    rupees: change ? paiseToRupeesInput(change.additionalFeePaise) : "2000"
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  function update(field, value) {
    setFields((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError("");
  }

  async function submit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (fields.title.trim().length < 2) nextErrors.title = "Give this request a clear title.";
    if (fields.description.trim().length < 5) nextErrors.description = "Explain what additional work is being requested.";
    const minutes = hoursToMinutes(fields.hours);
    if (!Number.isFinite(minutes) || minutes < 15) {
      nextErrors.hours = "Use quarter-hour steps with at least 0.25 hours.";
    }
    const paise = rupeesToPaise(fields.rupees);
    if (!Number.isFinite(paise)) nextErrors.rupees = "Enter additional fee in rupees, up to two decimal places.";
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      await onSave({
        title: fields.title,
        description: fields.description,
        additionalMinutes: minutes,
        additionalFeePaise: paise
      });
    } catch (error) {
      if (error instanceof ApiClientError && error.fields) setErrors(error.fields);
      setFormError(error.message);
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title={editing ? "Edit change request" : "Record a change request"}
      eyebrow={editing ? "Pending request" : "Something new was asked for"}
      onClose={onClose}
      size="md"
    >
      <form className="form-stack" onSubmit={submit} noValidate>
        <Field label="What was requested?" error={errors.title}>
          <input
            autoFocus
            value={fields.title}
            onChange={(event) => update("title", event.target.value)}
            placeholder="Add five product landing pages"
            maxLength={120}
          />
        </Field>
        <Field label="Context and boundary" error={errors.description}>
          <textarea
            rows={4}
            value={fields.description}
            onChange={(event) => update("description", event.target.value)}
            placeholder="Describe the new deliverable, why it is outside the original scope and any assumptions…"
            maxLength={2000}
          />
        </Field>
        <div className="field-row">
          <Field label="Additional time" error={errors.hours} hint="Your estimate in hours">
            <span className="input-affix">
              <input inputMode="decimal" value={fields.hours} onChange={(event) => update("hours", event.target.value)} />
              <span>hours</span>
            </span>
          </Field>
          <Field label="Additional fee" error={errors.rupees} hint="Enter 0 for a no-charge change">
            <span className="input-affix">
              <span>₹</span>
              <input inputMode="decimal" value={fields.rupees} onChange={(event) => update("rupees", event.target.value)} />
              <span>INR</span>
            </span>
          </Field>
        </div>
        <div className="info-callout">
          <Clock3 size={16} />
          <span>This request starts as <strong>pending</strong>. It only changes the revised agreement after your client approves it.</span>
        </div>
        {formError && <div className="form-alert">{formError}</div>}
        <div className="modal__actions">
          <button className="button button--ghost" type="button" onClick={onClose}>Cancel</button>
          <button className="button button--primary" type="submit" disabled={saving}>
            {saving ? "Saving request…" : editing ? "Save changes" : "Send for approval"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ShareModal({ url, onClose, replacing = false }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Modal
      open
      title={replacing ? "A fresh client link is ready" : "Client link is ready"}
      eyebrow={replacing ? "Previous link replaced" : "Sharing is now active"}
      onClose={onClose}
    >
      <div className="share-modal">
        <div className="share-modal__icon"><Link2 size={24} /></div>
        <p>
          Send this private link to <strong>your client</strong>. They can review the agreement and decide pending requests without creating an account.
        </p>
        <div className="copy-box">
          <code>{url}</code>
          <button className="button button--secondary button--small" type="button" onClick={copy}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
        <div className="warning-callout">
          <LockKeyhole size={16} />
          <span>For privacy, this full link is shown only now. You can rotate it later to create a new one.</span>
        </div>
        <div className="modal__actions">
          <button className="button button--primary" type="button" onClick={onClose}>Done</button>
        </div>
      </div>
    </Modal>
  );
}

export function ProjectPage() {
  const { projectId } = useParams();
  const queryClient = useQueryClient();
  const [baselineOpen, setBaselineOpen] = useState(false);
  const [changeModal, setChangeModal] = useState(null);
  const [shareUrl, setShareUrl] = useState("");
  const [shareWasReplaced, setShareWasReplaced] = useState(false);
  const [actionBusy, setActionBusy] = useState("");
  const [flash, setFlash] = useState("");
  const [actionError, setActionError] = useState("");

  const query = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => api.projects.get(projectId)
  });

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["project", projectId] }),
      queryClient.invalidateQueries({ queryKey: ["projects"] })
    ]);
  }

  async function handleBaseline(input) {
    await api.projects.update(projectId, input);
    await refresh();
    setBaselineOpen(false);
    setFlash("Draft baseline updated.");
  }

  async function handleChange(input) {
    if (changeModal?.mode === "edit") {
      await api.changes.update(projectId, changeModal.change.id, input);
    } else {
      await api.changes.create(projectId, input);
    }
    await refresh();
    setChangeModal(null);
    setFlash(changeModal?.mode === "edit" ? "Change request updated." : "Change request recorded as pending.");
  }

  async function handleShare(action) {
    setActionBusy(action);
    setActionError("");
    try {
      if (action === "enable") {
        const result = await api.projects.enableShare(projectId);
        setShareWasReplaced(false);
        setShareUrl(`${window.location.origin}${result.portalPath}`);
        setFlash("Baseline locked and client link enabled.");
      } else if (action === "rotate") {
        const result = await api.projects.rotateShare(projectId);
        setShareWasReplaced(true);
        setShareUrl(`${window.location.origin}${result.portalPath}`);
        setFlash("A new client link was created. The previous link no longer works.");
      } else if (action === "disable") {
        if (!window.confirm("Disable the client link? The client will not be able to view or decide requests until you enable a new link.")) return;
        await api.projects.disableShare(projectId);
        setFlash("Client link disabled.");
      } else if (action === "archive") {
        if (!window.confirm("Archive this agreement? It becomes read-only and its client link is disabled.")) return;
        await api.projects.archive(projectId);
        setFlash("Agreement archived.");
      }
      await refresh();
    } catch (error) {
      setActionError(error.message);
    } finally {
      setActionBusy("");
    }
  }

  async function withdraw(change) {
    if (!window.confirm(`Withdraw “${change.title}”? The client will no longer see it as pending.`)) return;
    setActionError("");
    try {
      await api.changes.withdraw(projectId, change.id);
      await refresh();
      setFlash("Pending request withdrawn.");
    } catch (error) {
      setActionError(error.message);
    }
  }

  if (query.isLoading) return <PageLoader label="Opening agreement…" />;

  if (query.error) {
    return (
      <div className="page-shell">
        <Link className="back-link" to="/app"><ArrowLeft size={16} /> Back to agreements</Link>
        <ErrorPanel
          title="This agreement could not be opened"
          message={query.error.message}
          onRetry={() => query.refetch()}
        />
      </div>
    );
  }

  const { project, summary, changes, audit } = query.data;
  const isDraft = project.status === "draft";
  const isActive = project.status === "active";
  const isArchived = project.status === "archived";
  const visibleChanges = changes.filter((change) => change.status !== "withdrawn");
  const pendingTotal = changes.filter((change) => change.status === "pending").length;

  return (
    <div className="page-shell project-page">
      <Link className="back-link" to="/app"><ArrowLeft size={16} /> Back to agreements</Link>

      <header className="project-heading">
        <div className="project-heading__copy">
          <div className="project-heading__meta">
            <StatusPill status={project.status} />
            <span>Prepared for {project.clientName}</span>
          </div>
          <h1>{project.title}</h1>
          <p>Created {formatDate(project.createdAt)} · {visibleChanges.length} {visibleChanges.length === 1 ? "change request" : "change requests"}</p>
        </div>
        <div className="project-heading__actions">
          {isDraft && (
            <button className="button button--secondary" type="button" onClick={() => setBaselineOpen(true)}>
              <Edit3 size={16} /> Edit baseline
            </button>
          )}
          {isActive && (
            <button className="button button--primary" type="button" onClick={() => setChangeModal({ mode: "create" })}>
              <Plus size={17} /> Add change request
            </button>
          )}
        </div>
      </header>

      {flash && (
        <div className="success-banner" role="status">
          <CheckCircle2 size={17} />
          <span>{flash}</span>
          <button type="button" aria-label="Dismiss message" onClick={() => setFlash("")}>×</button>
        </div>
      )}
      {actionError && <div className="form-alert" role="alert">{actionError}</div>}

      {isDraft && (
        <div className="state-callout state-callout--draft">
          <span><LockKeyhole size={19} /></span>
          <div>
            <strong>This agreement is still a private draft.</strong>
            <p>When you enable the client link, the original scope, hours and fee lock and the project becomes active.</p>
          </div>
          <button
            className="button button--primary button--small"
            type="button"
            disabled={actionBusy === "enable"}
            onClick={() => handleShare("enable")}
          >
            <Share2 size={16} />
            {actionBusy === "enable" ? "Preparing link…" : "Share & activate"}
          </button>
        </div>
      )}

      <AgreementMetrics summary={summary} />

      <div className="project-layout">
        <div className="project-main">
          <section className="content-card">
            <div className="content-card__head">
              <div>
                <span className="eyebrow">The boundary</span>
                <h2>Original agreed scope</h2>
              </div>
              {!isDraft && (
                <span className="locked-label"><LockKeyhole size={13} /> Baseline locked</span>
              )}
            </div>
            <p className="scope-copy">{project.scopeSummary}</p>
            <div className="scope-numbers">
              <span><small>Original time</small><strong>{formatDuration(project.originalMinutes)}</strong></span>
              <span><small>Original fee</small><strong>{formatMoney(project.originalFeePaise)}</strong></span>
            </div>
          </section>

          <section className="content-card">
            <div className="content-card__head">
              <div>
                <span className="eyebrow">Request ledger</span>
                <h2>Change requests</h2>
              </div>
              {pendingTotal > 0 && <span className="count-chip">{pendingTotal} pending</span>}
            </div>

            {changes.length === 0 ? (
              <div className="inner-empty">
                <span><FilePenLine size={23} /></span>
                <h3>{isDraft ? "Changes come after the baseline is shared." : "No changes requested yet."}</h3>
                <p>
                  {isDraft
                    ? "Activate the agreement first, then record any additional work as a formal request."
                    : "When the client asks for something outside the agreed scope, record it here with your added time and fee."}
                </p>
                {isActive && (
                  <button className="button button--secondary button--small" type="button" onClick={() => setChangeModal({ mode: "create" })}>
                    <Plus size={15} /> Record first request
                  </button>
                )}
              </div>
            ) : (
              <div className="change-list">
                {changes.map((change, index) => (
                  <article className={`change-card change-card--${change.status}`} key={change.id}>
                    <div className="change-card__rail">
                      <span>{String(changes.length - index).padStart(2, "0")}</span>
                      <i />
                    </div>
                    <div className="change-card__body">
                      <div className="change-card__head">
                        <StatusPill status={change.status} />
                        <span className="change-card__date">{formatDate(change.createdAt)}</span>
                      </div>
                      <h3>{change.title}</h3>
                      <p>{change.description}</p>
                      <div className="change-card__amounts">
                        <span><small>Additional time</small><strong>+ {formatDuration(change.additionalMinutes)}</strong></span>
                        <span><small>Additional fee</small><strong>+ {formatMoney(change.additionalFeePaise)}</strong></span>
                      </div>
                      {change.status === "approved" && (
                        <div className="decision-note decision-note--approved">
                          <CheckCircle2 size={15} />
                          <span>
                            <strong>Approved by {project.clientName}</strong>
                            {formatDateTime(change.decidedAt)}
                            {change.decisionNote && <q>{change.decisionNote}</q>}
                          </span>
                        </div>
                      )}
                      {change.status === "declined" && (
                        <div className="decision-note decision-note--declined">
                          <Clock3 size={15} />
                          <span>
                            <strong>Declined by {project.clientName}</strong>
                            {formatDateTime(change.decidedAt)}
                            {change.decisionNote && <q>{change.decisionNote}</q>}
                          </span>
                        </div>
                      )}
                      {change.status === "withdrawn" && (
                        <p className="withdrawn-note">Withdrawn by you. It was excluded from the client portal and all totals.</p>
                      )}
                      {change.status === "pending" && isActive && (
                        <div className="change-card__actions">
                          <button className="text-button" type="button" onClick={() => setChangeModal({ mode: "edit", change })}>
                            <Edit3 size={14} /> Edit
                          </button>
                          <button className="text-button text-button--danger" type="button" onClick={() => withdraw(change)}>
                            <Trash2 size={14} /> Withdraw
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="project-aside">
          <section className="content-card share-card">
            <div className="share-card__icon">
              {project.shareEnabled ? <Link2 size={20} /> : <Link2Off size={20} />}
            </div>
            <span className="eyebrow">Client portal</span>
            <h2>
              {isDraft && "Not shared yet"}
              {isActive && project.shareEnabled && "Link is active"}
              {isActive && !project.shareEnabled && "Sharing is off"}
              {isArchived && "Sharing is closed"}
            </h2>
            <p>
              {isDraft && "Sharing freezes this baseline. You can then record requests for your client to decide."}
              {isActive && project.shareEnabled && `Anyone with the private link can review requests as ${project.clientName}.`}
              {isActive && !project.shareEnabled && "The agreement stays active, but the client cannot open or decide requests."}
              {isArchived && "This agreement is read-only. Its previous client link no longer works."}
            </p>
            {isActive && project.shareEnabled && (
              <>
                <div className="share-card__status"><span /> Enabled {formatDate(project.shareCreatedAt)}</div>
                <div className="share-card__actions">
                  <button className="button button--secondary button--small" type="button" disabled={Boolean(actionBusy)} onClick={() => handleShare("rotate")}>
                    <RefreshCw size={15} /> {actionBusy === "rotate" ? "Replacing…" : "Replace link"}
                  </button>
                  <button className="text-button text-button--danger" type="button" disabled={Boolean(actionBusy)} onClick={() => handleShare("disable")}>
                    Disable
                  </button>
                </div>
              </>
            )}
            {isActive && !project.shareEnabled && (
              <button className="button button--primary button--small button--wide" type="button" disabled={actionBusy === "enable"} onClick={() => handleShare("enable")}>
                <Share2 size={15} /> {actionBusy === "enable" ? "Preparing…" : "Enable client link"}
              </button>
            )}
            {isDraft && (
              <button className="button button--primary button--small button--wide" type="button" disabled={actionBusy === "enable"} onClick={() => handleShare("enable")}>
                <Share2 size={15} /> {actionBusy === "enable" ? "Preparing…" : "Create client link"}
              </button>
            )}
          </section>

          <section className="content-card">
            <div className="content-card__head">
              <div>
                <span className="eyebrow">Trail</span>
                <h2>Activity</h2>
              </div>
              <History size={18} />
            </div>
            <ol className="activity-list">
              {audit.map((event) => {
                const Icon = activityIcons[event.action] || History;
                return (
                  <li key={event.id}>
                    <span className={`activity-list__icon activity-list__icon--${event.actorType}`}>
                      <Icon size={15} />
                    </span>
                    <div>
                      <p><strong>{event.actorName}</strong> {activityLabels[event.action] || event.action}.</p>
                      <time dateTime={event.createdAt}>{formatDateTime(event.createdAt)}</time>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {!isArchived && (
            <button className="archive-button" type="button" disabled={Boolean(actionBusy)} onClick={() => handleShare("archive")}>
              <Archive size={15} />
              {actionBusy === "archive" ? "Archiving…" : "Archive this agreement"}
            </button>
          )}
        </aside>
      </div>

      {baselineOpen && (
        <BaselineModal
          project={project}
          onClose={() => setBaselineOpen(false)}
          onSave={handleBaseline}
        />
      )}
      {changeModal && (
        <ChangeModal
          change={changeModal.mode === "edit" ? changeModal.change : null}
          onClose={() => setChangeModal(null)}
          onSave={handleChange}
        />
      )}
      {shareUrl && (
        <ShareModal
          url={shareUrl}
          replacing={shareWasReplaced}
          onClose={() => setShareUrl("")}
        />
      )}
    </div>
  );
}
