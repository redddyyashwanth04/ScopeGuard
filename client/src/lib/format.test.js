import { describe, expect, it } from "vitest";
import {
  formatDuration,
  formatMoney,
  hoursToMinutes,
  minutesToHoursInput,
  rupeesToPaise
} from "./format.js";

describe("agreement input conversions", () => {
  it("converts quarter-hour values into exact whole minutes", () => {
    expect(hoursToMinutes("40")).toBe(2400);
    expect(hoursToMinutes("8.25")).toBe(495);
    expect(hoursToMinutes("1.5")).toBe(90);
    expect(hoursToMinutes("0.75")).toBe(45);
  });

  it("rejects hour values that are not valid quarter-hour steps", () => {
    expect(hoursToMinutes("1.33")).toBeNaN();
    expect(hoursToMinutes("eight")).toBeNaN();
    expect(hoursToMinutes("-2")).toBeNaN();
  });

  it("converts rupee inputs into integer paise without floating-point drift", () => {
    expect(rupeesToPaise("40000")).toBe(4000000);
    expect(rupeesToPaise("8000.50")).toBe(800050);
    expect(rupeesToPaise("0.1")).toBe(10);
    expect(rupeesToPaise("-5")).toBeNaN();
    expect(rupeesToPaise("10.999")).toBeNaN();
  });

  it("round-trips display values for editing", () => {
    expect(minutesToHoursInput(2475)).toBe("41.25");
    expect(minutesToHoursInput(90)).toBe("1.5");
  });
});

describe("display formatters", () => {
  it("formats durations in readable hours and minutes", () => {
    expect(formatDuration(2400)).toBe("40h");
    expect(formatDuration(45)).toBe("45m");
    expect(formatDuration(495)).toBe("8h 15m");
  });

  it("formats integer paise as Indian rupees", () => {
    expect(formatMoney(4800000)).toContain("48,000.00");
    expect(formatMoney(0)).toContain("0.00");
  });
});
