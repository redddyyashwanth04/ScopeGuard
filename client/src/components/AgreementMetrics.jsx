import { ArrowRight, CircleDollarSign, Clock3, FileCheck2, Hourglass } from "lucide-react";
import { formatDuration, formatMoney } from "../lib/format.js";

function Metric({ icon: Icon, label, minutes, feePaise, tone, note }) {
  return (
    <article className={`metric-card metric-card--${tone}`}>
      <div className="metric-card__top">
        <span className="metric-card__icon">
          <Icon size={18} />
        </span>
        <span>{label}</span>
      </div>
      <strong>{formatMoney(feePaise)}</strong>
      <div className="metric-card__meta">
        <span>{formatDuration(minutes)}</span>
        {note && <small>{note}</small>}
      </div>
    </article>
  );
}

export function AgreementMetrics({ summary }) {
  return (
    <section className="metrics-grid" aria-label="Agreement totals">
      <Metric
        icon={FileCheck2}
        label="Original agreement"
        minutes={summary.original.minutes}
        feePaise={summary.original.feePaise}
        tone="paper"
      />
      <Metric
        icon={CircleDollarSign}
        label="Approved changes"
        minutes={summary.approved.minutes}
        feePaise={summary.approved.feePaise}
        tone="approved"
        note={summary.approved.feePaise === 0 ? "None yet" : "Added to baseline"}
      />
      <Metric
        icon={Clock3}
        label="Revised agreement"
        minutes={summary.revised.minutes}
        feePaise={summary.revised.feePaise}
        tone="revised"
        note="Original + approved"
      />
      <Metric
        icon={Hourglass}
        label="Pending — not included"
        minutes={summary.pending.minutes}
        feePaise={summary.pending.feePaise}
        tone="pending"
        note={summary.pending.feePaise === 0 ? "Nothing waiting" : "Awaiting client"}
      />
    </section>
  );
}
