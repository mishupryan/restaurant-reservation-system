// Restaurant operating configuration.
// Slots are fixed, non-overlapping 90-minute blocks with a built-in gap
// between them so a table can be cleaned/reset before the next seating.
// Using fixed discrete slots (rather than arbitrary start times) is what
// lets us enforce "no double booking" with a single database-level
// uniqueness constraint instead of fragile runtime overlap math.
export const TIME_SLOTS = [
  "11:00-12:30",
  "12:30-14:00",
  "14:00-15:30",
  "17:00-18:30",
  "18:30-20:00",
  "20:00-21:30",
];

export const ROLES = {
  CUSTOMER: "customer",
  ADMIN: "admin",
};

export const RESERVATION_STATUS = {
  CONFIRMED: "confirmed",
  CANCELLED: "cancelled",
};
