import { AlertTriangle, RotateCw } from "lucide-react";

export function ErrorPanel({
  title = "We couldn’t load this view",
  message,
  onRetry,
  actionLabel = "Try again"
}) {
  return (
    <div className="error-panel" role="alert">
      <span className="error-panel__icon">
        <AlertTriangle size={20} />
      </span>
      <div>
        <h3>{title}</h3>
        <p>{message || "Something went wrong. Please try again."}</p>
      </div>
      {onRetry && (
        <button className="button button--secondary button--small" type="button" onClick={onRetry}>
          <RotateCw size={15} />
          {actionLabel}
        </button>
      )}
    </div>
  );
}
