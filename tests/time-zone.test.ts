import { describe, expect, it } from "vitest";
import { formatDayInZone, formatInZone, isValidTimeZone, zonedToUtc } from "@/lib/time-zone";

const utc = (local: string, tz: string) => zonedToUtc(local, tz)?.toISOString();

describe("workspace time zone (US-019)", () => {
  it("stores 09:00 in Nairobi as 06:00 UTC and shows it as 09:00", () => {
    expect(utc("2026-12-14T09:00", "Africa/Nairobi")).toBe("2026-12-14T06:00:00.000Z");
    expect(formatInZone("2026-12-14T06:00:00.000Z", "Africa/Nairobi")).toBe("14 Dec 2026, 09:00");
  });

  it("follows daylight saving, half-hour zones and date changes", () => {
    expect(utc("2026-07-01T09:00", "America/New_York")).toBe("2026-07-01T13:00:00.000Z");
    expect(utc("2026-12-01T09:00", "America/New_York")).toBe("2026-12-01T14:00:00.000Z");
    expect(utc("2026-12-14T00:30", "Asia/Kolkata")).toBe("2026-12-13T19:00:00.000Z");
    expect(utc("2026-12-14T00:00", "Pacific/Kiritimati")).toBe("2026-12-13T10:00:00.000Z");
    expect(formatInZone("2026-12-31T23:30:00Z", "Africa/Nairobi")).toBe("1 Jan 2027, 02:30");
    expect(formatInZone("2026-12-14T21:00:00Z", "Africa/Nairobi")).toBe("15 Dec 2026, 00:00");
  });

  it("handles the hour that is skipped and the hour that happens twice", () => {
    expect(utc("2026-03-08T02:30", "America/New_York")).toBe("2026-03-08T07:30:00.000Z"); // shown as 03:30
    expect(utc("2026-11-01T01:30", "America/New_York")).toBe("2026-11-01T05:30:00.000Z"); // the first 01:30
    expect(utc("2026-03-08T09:00", "America/New_York")).toBe("2026-03-08T13:00:00.000Z");
    expect(utc("2026-03-07T23:00", "America/New_York")).toBe("2026-03-08T04:00:00.000Z");
  });

  it("refuses what is not a time, and reads an unknown zone as UTC", () => {
    expect(zonedToUtc("", "UTC")).toBeNull();
    expect(zonedToUtc("2026-13-01T09:00", "UTC")).toBeNull();
    expect(isValidTimeZone("Mars/Olympus")).toBe(false);
    expect(formatInZone("2026-12-14T06:00:00Z", "Mars/Olympus")).toBe("14 Dec 2026, 06:00");
    expect(formatInZone("2026-12-14T06:00:00Z", null)).toBe("14 Dec 2026, 06:00");
  });

  it("says today and tomorrow by the workspace's calendar, not the server's", () => {
    const now = new Date("2026-12-13T22:00:00Z"); // already the 14th in Nairobi
    expect(formatDayInZone(new Date("2026-12-14T06:00:00Z"), "Africa/Nairobi", now)).toBe("Today, 09:00");
    expect(formatDayInZone(new Date("2026-12-14T06:00:00Z"), "UTC", now)).toBe("Tomorrow, 06:00");
    expect(formatDayInZone(new Date("2026-12-20T06:00:00Z"), "UTC", now)).toBe("20 Dec, 06:00");
    expect(formatDayInZone(null, "UTC", now)).toBe("");
  });
});
