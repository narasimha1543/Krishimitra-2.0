import { describe, expect, it } from "vitest";
import { generateCalendar } from "./calendar";
import { CROPS } from "./crops";
import {
  buildFarmAlerts,
  describeWeatherCode,
  formatClock,
  formatDayLabel,
} from "../weather-codes";

describe("generateCalendar", () => {
  const SOWING = "2026-06-01";

  it("throws for unknown crop or invalid dates", () => {
    expect(() => generateCalendar("unicorn", SOWING)).toThrow();
    expect(() => generateCalendar("rice", "01-06-2026")).toThrow();
    expect(() => generateCalendar("rice", "not-a-date")).toThrow();
  });

  it("emits the full template starting at the sowing date", () => {
    const tasks = generateCalendar("rice", SOWING);
    expect(tasks.length).toBeGreaterThan(10);
    expect(tasks[0]!.date).toBe(SOWING);
    expect(tasks[0]!.task).toBe("cal.t0");
  });

  it("scales the last task to the crop duration", () => {
    for (const crop of CROPS) {
      const tasks = generateCalendar(crop.id, SOWING);
      const last = tasks[tasks.length - 1]!;
      const expected = new Date(`${SOWING}T00:00:00Z`);
      expected.setUTCDate(expected.getUTCDate() + crop.durationDays);
      expect(last.date).toBe(expected.toISOString().slice(0, 10));
    }
  });

  it("keeps dates strictly non-decreasing", () => {
    const tasks = generateCalendar("tomato", SOWING);
    for (let i = 1; i < tasks.length; i += 1) {
      expect(tasks[i]!.date >= tasks[i - 1]!.date).toBe(true);
    }
  });

  it("handles month and year rollovers", () => {
    const tasks = generateCalendar("wheat", "2026-11-20"); // 120 days → into 2027
    const last = tasks[tasks.length - 1]!;
    expect(last.date.startsWith("2027-")).toBe(true);
  });

  it("produces translated task and note keys", () => {
    const tasks = generateCalendar("rice", SOWING);
    for (const task of tasks) {
      expect(task.task).toMatch(/^cal\.t\d+$/);
      expect(task.notes).toMatch(/^cal\.n\d+$/);
    }
  });
});

describe("weather helpers", () => {
  it("maps WMO codes to labelled conditions", () => {
    expect(describeWeatherCode(0).icon).toBe("sun");
    expect(describeWeatherCode(2).icon).toBe("cloud-sun");
    expect(describeWeatherCode(63).icon).toBe("cloud-rain");
    expect(describeWeatherCode(95).icon).toBe("cloud-lightning");
    expect(describeWeatherCode(90).label).toBe("wx.mixed"); // gap between snow showers and thunder
  });

  it("raises farm alerts for rain, heat and wind", () => {
    const calm = buildFarmAlerts({
      rainChanceNext24h: 0,
      rainMmNext24h: 0,
      temperature: 28,
      windSpeed: 8,
    });
    expect(calm).toHaveLength(0);

    const stormy = buildFarmAlerts({
      rainChanceNext24h: 80,
      rainMmNext24h: 12,
      temperature: 41,
      windSpeed: 45,
    });
    expect(stormy.map((a) => a.id)).toEqual(["rain", "heat", "wind"]);
  });

  it("formats clocks as 12-hour and day labels as dd/mm", () => {
    expect(formatClock("2026-09-22T06:05")).toBe("6:05 AM");
    expect(formatClock("2026-09-22T00:30")).toBe("12:30 AM");
    expect(formatClock("2026-09-22T18:00")).toBe("6:00 PM");
    expect(formatDayLabel("2026-09-22")).toMatch(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) 22\/09$/);
  });
});
