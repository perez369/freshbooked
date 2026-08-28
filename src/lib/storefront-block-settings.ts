export type BookingBlockStyle = "form" | "wizard";

export type BookingBlockSettings = {
  bookingStyle?: BookingBlockStyle;
};

export function parseBookingBlockStyle(settings: unknown): BookingBlockStyle {
  if (settings && typeof settings === "object" && "bookingStyle" in settings) {
    const style = (settings as BookingBlockSettings).bookingStyle;
    if (style === "wizard") return "wizard";
  }
  return "form";
}

export function bookingBlockSettings(style: BookingBlockStyle): BookingBlockSettings {
  return { bookingStyle: style };
}

export type LiquidBlockSettings = {
  templateHandle?: string;
  source?: string;
};

export function parseLiquidBlockSettings(settings: unknown): LiquidBlockSettings {
  if (!settings || typeof settings !== "object") return {};
  const obj = settings as Record<string, unknown>;
  return {
    templateHandle:
      typeof obj.templateHandle === "string" ? obj.templateHandle.trim() : undefined,
    source: typeof obj.source === "string" ? obj.source : undefined,
  };
}
