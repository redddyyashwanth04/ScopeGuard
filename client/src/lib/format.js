const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2
});

export function formatMoney(paise) {
  return inrFormatter.format(Number(paise || 0) / 100);
}

export function formatDuration(minutes) {
  const total = Number(minutes || 0);
  if (total === 0) return "0h";
  const hours = Math.floor(total / 60);
  const remainder = total % 60;
  if (hours === 0) return `${remainder}m`;
  if (remainder === 0) return `${hours}h`;
  return `${hours}h ${remainder}m`;
}

/**
 * Converts a quarter-hour input into exact whole minutes.
 * Accepted examples: 8, 8.25, 1.5, 0.75.
 */
export function hoursToMinutes(value) {
  const text = String(value).trim();
  if (!/^\d+(?:\.(?:0|00|25|5|50|75))?$/.test(text)) {
    return Number.NaN;
  }
  const [hours, fraction = ""] = text.split(".");
  const fractionMinutes = {
    "": 0,
    "0": 0,
    "00": 0,
    "25": 15,
    "5": 30,
    "50": 30,
    "75": 45
  };
  return Number(hours) * 60 + fractionMinutes[fraction];
}

export function minutesToHoursInput(minutes) {
  const hours = Number(minutes || 0) / 60;
  return String(Number(hours.toFixed(2)));
}

export function minutesToClock(minutes) {
  const total = Number(minutes || 0);
  const hours = Math.floor(total / 60);
  const remainder = total % 60;
  return [hours, String(remainder).padStart(2, "0")];
}

/**
 * Converts a rupee input with at most two decimal places into integer paise.
 */
export function rupeesToPaise(value) {
  const text = String(value).trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) {
    return Number.NaN;
  }
  const [rupees, fraction = ""] = text.split(".");
  const paise = Number((fraction + "00").slice(0, 2));
  return Number(rupees) * 100 + paise;
}

export function paiseToRupeesInput(paise) {
  const value = Number(paise || 0) / 100;
  return String(Number(value.toFixed(2)));
}

export function formatDate(value, options = {}) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options
  }).format(new Date(value));
}

export function formatDateTime(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(value));
}

export function statusLabel(status) {
  const labels = {
    pending: "Awaiting decision",
    approved: "Approved",
    declined: "Declined",
    withdrawn: "Withdrawn",
    draft: "Draft agreement",
    active: "Active agreement",
    archived: "Archived"
  };
  return labels[status] || status;
}
