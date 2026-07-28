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
