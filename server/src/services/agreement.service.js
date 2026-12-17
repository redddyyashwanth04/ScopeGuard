const zeroTotals = () => ({
  minutes: 0,
  feePaise: 0
});

function addToTotals(totals, change) {
  totals.minutes += change.additionalMinutes;
  totals.feePaise += change.additionalFeePaise;
}

/**
 * The single source of truth for agreement arithmetic.
 * Only approved requests move from "requested" to "revised".
 */
export function summarizeAgreement(project, changes) {
  const approved = zeroTotals();
  const pending = zeroTotals();
  const declined = zeroTotals();

  for (const change of changes) {
    if (change.status === "approved") {
      addToTotals(approved, change);
    } else if (change.status === "pending") {
      addToTotals(pending, change);
    } else if (change.status === "declined") {
      addToTotals(declined, change);
    }
  }

  return {
    original: {
      minutes: project.originalMinutes,
      feePaise: project.originalFeePaise
    },
    approved,
    pending,
    declined,
    revised: {
      minutes: project.originalMinutes + approved.minutes,
      feePaise: project.originalFeePaise + approved.feePaise
    }
  };
}
