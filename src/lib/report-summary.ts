/**
 * Module-specific summaries for saved reports.
 *
 * Reports store the engine output as JSONB, so the shape depends on the module
 * that produced it. These helpers pull out the human-relevant numbers and
 * tolerate missing fields — old rows must never crash the page.
 */

export interface ReportLine {
  label: string;
  value: string;
}

export interface ReportSummary {
  /** Headline shown above the details. */
  headline: ReportLine[];
  /** Product lines for fertilizer reports. */
  lines?: ReportLine[];
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function rupees(value: number): string {
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

export function summarizeReport(module: string, output: unknown): ReportSummary {
  const root = asRecord(output);

  if (module === "rotation" && root) {
    const top = asRecord(root["top"]);
    if (top) {
      const headline: ReportLine[] = [];
      const match = num(top["match"]);
      const profit = num(top["estimatedProfit"]);
      const days = num(top["durationDays"]);
      if (match !== null) headline.push({ label: "confidence", value: `${match}%` });
      if (profit !== null) headline.push({ label: "estimatedProfit", value: rupees(profit) });
      if (days !== null) headline.push({ label: "duration", value: `{${days}}` });
      return { headline };
    }
  }

  if (module === "fertilizer" && root) {
    const headline: ReportLine[] = [];
    const totalCost = num(root["totalCost"]);
    const area = num(root["areaAcres"]);
    const demand = asRecord(root["demand"]);
    if (totalCost !== null) headline.push({ label: "totalCost", value: rupees(totalCost) });
    if (area !== null) headline.push({ label: "area", value: `{${area}}` });
    if (demand) {
      for (const nutrient of ["n", "p", "k"] as const) {
        const value = num(demand[nutrient]);
        if (value !== null) {
          headline.push({ label: nutrient.toUpperCase(), value: `${value} kg` });
        }
      }
    }
    const lines: ReportLine[] = [];
    if (Array.isArray(root["lines"])) {
      for (const raw of root["lines"]) {
        const line = asRecord(raw);
        if (!line) continue;
        const qty = num(line["quantityKg"]);
        const cost = num(line["cost"]);
        const parts: string[] = [];
        if (qty !== null) parts.push(`${qty} kg`);
        if (cost !== null) parts.push(rupees(cost));
        if (parts.length > 0)
          lines.push({ label: str(line["key"]) || "item", value: parts.join(" · ") });
      }
    }
    return { headline, lines };
  }

  if (module === "disease" && root) {
    const top = asRecord(root["top"]);
    if (top) {
      const headline: ReportLine[] = [];
      const confidence = num(top["confidence"]);
      const name = str(top["name"]);
      if (name) headline.push({ label: "possibleDisease", value: name });
      if (confidence !== null) headline.push({ label: "confidence", value: `${confidence}%` });
      return { headline };
    }
  }

  if (module === "calendar" && root) {
    return { headline: [] };
  }

  return { headline: [] };
}
