import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, LockKeyhole, Share2, Sparkles } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { ApiClientError, api } from "../api/client.js";
import { ErrorPanel } from "../components/ErrorPanel.jsx";
import { hoursToMinutes, rupeesToPaise } from "../lib/format.js";

const initialFields = {
  title: "",
  clientName: "",
  scopeSummary: "",
  originalHours: "40",
  originalRupees: "40000"
};

function validate(fields) {
  const errors = {};
  if (fields.title.trim().length < 2) errors.title = "Give the project a clear title.";
  if (fields.clientName.trim().length < 2) errors.clientName = "Enter the client or business name.";
  if (fields.scopeSummary.trim().length < 10) {
    errors.scopeSummary = "Describe the agreed deliverable in at least 10 characters.";
  }
  const minutes = hoursToMinutes(fields.originalHours);
  if (!Number.isFinite(minutes) || minutes < 15) {
    errors.originalHours = "Use quarter-hour steps, for example 40 or 2.25 (minimum 0.25).";
  }
  const paise = rupeesToPaise(fields.originalRupees);
  if (!Number.isFinite(paise)) {
    errors.originalRupees = "Enter a whole rupee amount with up to two decimal places.";
  }
  return { errors, minutes, paise };
}

export function NewProjectPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [fields, setFields] = useState(initialFields);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const mutation = useMutation({
    mutationFn: (details) => api.projects.create(details),
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      navigate(`/app/projects/${data.project.id}`);
    }
  });

  function update(field, value) {
    setFields((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError("");
  }

  function handleSubmit(event) {
    event.preventDefault();
    const checked = validate(fields);
    if (Object.keys(checked.errors).length) {
      setErrors(checked.errors);
      return;
    }
    mutation.mutate(
      {
        title: fields.title,
        clientName: fields.clientName,
        scopeSummary: fields.scopeSummary,
        originalMinutes: checked.minutes,
        originalFeePaise: checked.paise
      },
      {
        onError: (error) => {
          if (error instanceof ApiClientError && error.fields) setErrors(error.fields);
          setFormError(error.message);
        }
      }
    );
  }

  return (
    <div className="page-shell page-shell--narrow">
      <Link className="back-link" to="/app">
        <ArrowLeft size={16} />
        Back to agreements
      </Link>

      <header className="page-heading">
        <div>
          <span className="eyebrow">New agreement · Draft</span>
          <h1>Put the original agreement on record.</h1>
          <p>These become the baseline. They lock automatically when you share the client link.</p>
        </div>
      </header>

      {mutation.error && (
        <ErrorPanel
          title="The agreement wasn’t created"
          message={mutation.error.message}
        />
      )}

      <div className="create-layout">
        <form className="form-card" onSubmit={handleSubmit} noValidate>
          <div className="form-card__section">
            <div className="form-card__legend">
              <span>01</span>
              <div>
                <h2>Who and what</h2>
                <p>A name your client will recognize.</p>
              </div>
            </div>

            <div className="field-row">
              <label className="field">
                <span>Project title</span>
                <input
                  autoFocus
                  name="title"
                  value={fields.title}
                  onChange={(event) => update("title", event.target.value)}
                  aria-invalid={Boolean(errors.title)}
                  maxLength={120}
                  placeholder="Website redesign"
                />
                {errors.title && <small className="field__error">{errors.title}</small>}
              </label>
              <label className="field">
                <span>Client or business</span>
                <input
                  name="clientName"
                  value={fields.clientName}
                  onChange={(event) => update("clientName", event.target.value)}
                  aria-invalid={Boolean(errors.clientName)}
                  maxLength={100}
                  placeholder="Northstar Bakery"
                />
                {errors.clientName && <small className="field__error">{errors.clientName}</small>}
              </label>
            </div>

            <label className="field">
              <span>Agreed scope</span>
              <textarea
                name="scopeSummary"
                rows={5}
                value={fields.scopeSummary}
                onChange={(event) => update("scopeSummary", event.target.value)}
                aria-invalid={Boolean(errors.scopeSummary)}
                maxLength={3000}
                placeholder="Describe the deliverables, pages, features and anything explicitly excluded…"
              />
              <span className="field__hint">
                Plain language works best. Mention the boundary—not just the deliverables.
              </span>
              {errors.scopeSummary && <small className="field__error">{errors.scopeSummary}</small>}
            </label>
          </div>

          <div className="form-card__section">
            <div className="form-card__legend">
              <span>02</span>
              <div>
                <h2>The original numbers</h2>
                <p>Time and fee form the baseline every change is measured against.</p>
              </div>
            </div>

            <div className="field-row">
              <label className="field">
                <span>Original estimate</span>
                <span className="input-affix">
                  <input
                    inputMode="decimal"
                    name="originalHours"
                    value={fields.originalHours}
                    onChange={(event) => update("originalHours", event.target.value)}
                    aria-invalid={Boolean(errors.originalHours)}
                    placeholder="40"
                  />
                  <span>hours</span>
                </span>
                <span className="field__hint">Quarter-hour steps are supported.</span>
                {errors.originalHours && <small className="field__error">{errors.originalHours}</small>}
              </label>
              <label className="field">
                <span>Original fee</span>
                <span className="input-affix">
                  <span>₹</span>
                  <input
                    inputMode="decimal"
                    name="originalRupees"
                    value={fields.originalRupees}
                    onChange={(event) => update("originalRupees", event.target.value)}
                    aria-invalid={Boolean(errors.originalRupees)}
                    placeholder="40000"
                  />
                  <span>INR</span>
                </span>
                <span className="field__hint">Stored as exact integer paise.</span>
                {errors.originalRupees && <small className="field__error">{errors.originalRupees}</small>}
              </label>
            </div>
          </div>

          {formError && <div className="form-alert">{formError}</div>}

          <div className="form-card__actions">
            <Link className="button button--ghost" to="/app">
              Cancel
            </Link>
            <button className="button button--primary" type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving agreement…" : "Save draft agreement"}
              {!mutation.isPending && <ArrowRight size={17} />}
            </button>
          </div>
        </form>

        <aside className="create-aside">
          <div className="create-aside__card create-aside__card--dark">
            <Sparkles size={20} />
            <h3>What “good” looks like</h3>
            <p>
              A clear original agreement makes every future addition easier to judge. Write it as if your future self and your client both need to understand it months from now.
            </p>
          </div>
          <div className="create-aside__step">
            <span><LockKeyhole size={17} /></span>
            <div>
              <strong>Draft it privately</strong>
              <p>Edit the baseline freely until you are ready.</p>
            </div>
          </div>
          <div className="create-aside__step">
            <span><Share2 size={17} /></span>
            <div>
              <strong>Share to activate</strong>
              <p>The original scope, hours and fee lock as soon as the client link is created.</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
