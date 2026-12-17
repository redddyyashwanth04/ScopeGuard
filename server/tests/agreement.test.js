import { describe, expect, it } from "vitest";
import { summarizeAgreement } from "../src/services/agreement.service.js";

const project = { originalMinutes: 2400, originalFeePaise: 4000000 };
const change = (status, minutes, feePaise) => ({
  status,
  additionalMinutes: minutes,
  additionalFeePaise: feePaise
});

describe("summarizeAgreement", () => {
  it("keeps the original totals when there are no requests", () => {
    expect(summarizeAgreement(project, [])).toEqual({
      original: { minutes: 2400, feePaise: 4000000 },
      approved: { minutes: 0, feePaise: 0 },
      pending: { minutes: 0, feePaise: 0 },
      declined: { minutes: 0, feePaise: 0 },
      revised: { minutes: 2400, feePaise: 4000000 }
    });
  });

  it("excludes pending requests from the revised agreement", () => {
    const summary = summarizeAgreement(project, [
      change("pending", 480, 800000)
    ]);

    expect(summary.approved).toEqual({ minutes: 0, feePaise: 0 });
    expect(summary.pending).toEqual({ minutes: 480, feePaise: 800000 });
    expect(summary.revised).toEqual({ minutes: 2400, feePaise: 4000000 });
  });

  it("adds only approved requests to the revised agreement", () => {
    const summary = summarizeAgreement(project, [
      change("approved", 480, 800000),
      change("approved", 45, 75000),
      change("pending", 180, 300000),
      change("declined", 300, 500000),
      change("withdrawn", 90, 150000)
    ]);

    expect(summary.approved).toEqual({ minutes: 525, feePaise: 875000 });
    expect(summary.pending).toEqual({ minutes: 180, feePaise: 300000 });
    expect(summary.declined).toEqual({ minutes: 300, feePaise: 500000 });
    expect(summary.revised).toEqual({ minutes: 2925, feePaise: 4875000 });
  });

  it("supports a no-charge request without losing its additional time", () => {
    const summary = summarizeAgreement(project, [
      change("approved", 30, 0)
    ]);

    expect(summary.approved).toEqual({ minutes: 30, feePaise: 0 });
    expect(summary.revised).toEqual({ minutes: 2430, feePaise: 4000000 });
  });

  it("keeps large paise totals exact", () => {
    const largeProject = {
      originalMinutes: 100000,
      originalFeePaise: 9999999999900
    };
    const summary = summarizeAgreement(largeProject, [
      change("approved", 50, 100)
    ]);

    expect(summary.revised).toEqual({
      minutes: 100050,
      feePaise: 10000000000000
    });
  });
});
