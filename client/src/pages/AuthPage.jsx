import { useState } from "react";
import { ArrowRight, Check, Eye, EyeOff, LockKeyhole, Sparkles } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ApiClientError } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { Logo } from "../components/Logo.jsx";

function validate(mode, fields) {
  const errors = {};
  if (mode === "register" && fields.name.trim().length < 2) {
    errors.name = "Enter your full name.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) {
    errors.email = "Enter a valid email address.";
  }
  if (mode === "register" && fields.password.length < 8) {
    errors.password = "Use at least 8 characters.";
  } else if (!fields.password) {
    errors.password = "Enter your password.";
  }
  return errors;
}

export function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { user, loading, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [fields, setFields] = useState({
    name: "",
    email: "",
    password: ""
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (!loading && user) {
    return <Navigate to={location.state?.from || "/app"} replace />;
  }

  function update(field, value) {
    setFields((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validate(mode, fields);
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setFormError("");
    try {
      if (isRegister) {
        await register({
          name: fields.name,
          email: fields.email,
          password: fields.password
        });
      } else {
        await login({ email: fields.email, password: fields.password });
      }
      navigate(location.state?.from || "/app", { replace: true });
    } catch (error) {
      if (error instanceof ApiClientError && error.fields) {
        setErrors(error.fields);
      }
      setFormError(error.message || "We could not complete that request.");
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo() {
    setFields({
      name: "",
      email: "demo@scopeguard.local",
      password: "ScopeDemo!2026"
    });
    setErrors({});
    setFormError("");
  }

  return (
    <div className="auth-layout">
      <aside className="auth-story">
        <div className="auth-story__top">
          <Logo light to={isRegister ? "/register" : "/login"} />
          <span className="auth-story__edition">Freelance edition · 01</span>
        </div>

        <div className="auth-story__copy">
          <span className="kicker kicker--light">
            <span className="kicker__dot" />
            Clear work. Clear agreements.
          </span>
          <h1>
            Scope changes,
            <br />
            <em>settled.</em>
          </h1>
          <p>
            Turn “can you also add this?” into a clear request with a real decision—and an agreement everyone understands.
          </p>
        </div>

        <div className="ledger-preview" aria-label="Example change approval ledger">
          <div className="ledger-preview__head">
            <span>Northstar · Website redesign</span>
            <span className="live-dot">Live ledger</span>
          </div>
          <div className="ledger-preview__row">
            <span>Original agreement</span>
            <strong>40h · ₹40,000</strong>
          </div>
          <div className="ledger-preview__row ledger-preview__row--approved">
            <span>
              <Check size={14} /> Approved addition
            </span>
            <strong>+ 8h · + ₹8,000</strong>
          </div>
          <div className="ledger-preview__row ledger-preview__row--pending">
            <span>Pending request</span>
            <strong>3h · ₹3,000</strong>
          </div>
          <div className="ledger-preview__total">
            <span>Revised agreement</span>
            <strong>48h · ₹48,000</strong>
          </div>
          <p className="ledger-preview__foot">
            <LockKeyhole size={13} /> Pending work stays outside the agreement.
          </p>
        </div>

        <p className="auth-story__foot">A small ledger with a strong point of view.</p>
      </aside>

      <main className="auth-panel">
        <div className="auth-card">
          <div className="auth-card__heading">
            <span className="eyebrow">{isRegister ? "Create your workspace" : "Welcome back"}</span>
            <h2>{isRegister ? "Start with a clear agreement." : "Pick up where you left off."}</h2>
            <p>
              {isRegister
                ? "Set up your first project and make every extra request explicit."
                : "Sign in to review projects, pending requests and client decisions."}
            </p>
          </div>

          {formError && (
            <div className="form-alert" role="alert">
              {formError}
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            {isRegister && (
              <label className="field">
                <span>Your name</span>
                <input
                  autoComplete="name"
                  name="name"
                  value={fields.name}
                  onChange={(event) => update("name", event.target.value)}
                  aria-invalid={Boolean(errors.name)}
                  placeholder="e.g. Ananya Sharma"
                />
                {errors.name && <small className="field__error">{errors.name}</small>}
              </label>
            )}

            <label className="field">
              <span>Email address</span>
              <input
                autoComplete="email"
                inputMode="email"
                name="email"
                type="email"
                value={fields.email}
                onChange={(event) => update("email", event.target.value)}
                aria-invalid={Boolean(errors.email)}
                placeholder="you@studio.com"
              />
              {errors.email && <small className="field__error">{errors.email}</small>}
            </label>

            <label className="field">
              <span>Password</span>
              <span className="password-input">
                <input
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={fields.password}
                  onChange={(event) => update("password", event.target.value)}
                  aria-invalid={Boolean(errors.password)}
                  placeholder={isRegister ? "At least 8 characters" : "Your password"}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
              {errors.password && <small className="field__error">{errors.password}</small>}
            </label>

            <button className="button button--primary button--wide" type="submit" disabled={submitting}>
              {submitting ? "Just a moment…" : isRegister ? "Create my workspace" : "Sign in to ScopeGuard"}
              {!submitting && <ArrowRight size={17} />}
            </button>
          </form>

          {!isRegister && (
            <button className="demo-fill" type="button" onClick={fillDemo}>
              <Sparkles size={15} />
              Fill demo account details
            </button>
          )}

          <p className="auth-switch">
            {isRegister ? "Already keeping scope clear?" : "New to ScopeGuard?"}{" "}
            <Link to={isRegister ? "/login" : "/register"}>
              {isRegister ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
