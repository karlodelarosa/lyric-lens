import { describe, expect, it } from "vitest";
import {
  CHRISTMAS_EXPIRES_AT,
  isChristmasActive,
} from "../src/app/lib/christmasTheme";

describe("Christmas theme expiry in Asia/Manila", () => {
  it("stays enabled through the last millisecond of December 31", () => {
    expect(isChristmasActive(Date.parse("2026-12-31T23:59:59.999+08:00"))).toBe(
      true,
    );
  });
  it("restores the default at midnight on January 1", () => {
    expect(isChristmasActive(Date.parse("2027-01-01T00:00:00+08:00"))).toBe(
      false,
    );
    expect(isChristmasActive(Date.parse("2027-12-15T00:00:00+08:00"))).toBe(
      false,
    );
  });
  it("uses a single absolute cutoff independent of the device timezone", () => {
    expect(CHRISTMAS_EXPIRES_AT).toBe(Date.parse("2026-12-31T16:00:00Z"));
  });
});
