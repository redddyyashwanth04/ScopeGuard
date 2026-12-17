import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AgreementMetrics } from "./AgreementMetrics.jsx";
import { formatMoney } from "../lib/format.js";

const summary = {
  original: { minutes: 2400, feePaise: 4000000 },
  approved: { minutes: 480, feePaise: 800000 },
  pending: { minutes: 180, feePaise: 300000 },
  declined: { minutes: 0, feePaise: 0 },
  revised: { minutes: 2880, feePaise: 4800000 }
};

describe("AgreementMetrics", () => {
  it("shows original, approved and revised totals as separate figures", () => {
    render(<AgreementMetrics summary={summary} />);

    expect(screen.getByText("Original agreement")).toBeInTheDocument();
    expect(screen.getByText("Approved changes")).toBeInTheDocument();
    expect(screen.getByText("Revised agreement")).toBeInTheDocument();
    expect(screen.getByText(formatMoney(4000000))).toBeInTheDocument();
    expect(screen.getAllByText(formatMoney(4800000))).toHaveLength(1);
    expect(screen.getByText("48h")).toBeInTheDocument();
  });

  it("labels pending requests as excluded from the agreement", () => {
    render(<AgreementMetrics summary={summary} />);

    expect(screen.getByText("Pending — not included")).toBeInTheDocument();
    expect(screen.getByText(formatMoney(300000))).toBeInTheDocument();
    expect(screen.getByText("Awaiting client")).toBeInTheDocument();
  });
});
