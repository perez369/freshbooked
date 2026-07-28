export const SERVICES_LAYOUTS = ["LIST", "GRID"] as const;

export type ServicesLayout = (typeof SERVICES_LAYOUTS)[number];

export const SERVICES_LAYOUT_LABELS: Record<ServicesLayout, string> = {
  LIST: "List",
  GRID: "Grid with images",
};

export const SERVICES_LAYOUT_DESCRIPTIONS: Record<ServicesLayout, string> = {
  LIST: "Compact rows with name, duration, and price.",
  GRID: "Card grid with an image area on each service.",
};

export function parseServicesLayout(raw: string | null | undefined): ServicesLayout {
  const value = String(raw ?? "").toUpperCase();
  if (value === "GRID") return value;
  return "LIST";
}
