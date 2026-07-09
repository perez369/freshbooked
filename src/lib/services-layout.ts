export const SERVICES_LAYOUTS = ["LIST", "GRID", "FULLWIDTH"] as const;

export type ServicesLayout = (typeof SERVICES_LAYOUTS)[number];

export const SERVICES_LAYOUT_LABELS: Record<ServicesLayout, string> = {
  LIST: "List",
  GRID: "Grid with images",
  FULLWIDTH: "Full width",
};

export const SERVICES_LAYOUT_DESCRIPTIONS: Record<ServicesLayout, string> = {
  LIST: "Compact rows with name, duration, and price.",
  GRID: "Card grid with an image area on each service.",
  FULLWIDTH: "Large full-width rows for a bold showcase.",
};

export function parseServicesLayout(raw: string | null | undefined): ServicesLayout {
  const value = String(raw ?? "").toUpperCase();
  if (value === "GRID" || value === "FULLWIDTH") return value;
  return "LIST";
}
