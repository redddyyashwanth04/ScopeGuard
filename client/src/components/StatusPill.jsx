import { Check, Clock3, MinusCircle, X } from "lucide-react";
import { statusLabel } from "../lib/format.js";

const icons = {
  pending: Clock3,
  approved: Check,
  declined: X,
  withdrawn: MinusCircle,
  draft: Clock3,
  active: Check,
  archived: MinusCircle
};

export function StatusPill({ status }) {
  const Icon = icons[status] || Clock3;
  return (
    <span className={`status-pill status-pill--${status}`}>
      <Icon size={13} strokeWidth={2.5} />
      {statusLabel(status)}
    </span>
  );
}
