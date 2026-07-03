// Mirrors backend/src/config/constants.js - kept in sync manually since the
// two apps are deployed independently. See README for rationale.
export const TIME_SLOTS = [
  "11:00-12:30",
  "12:30-14:00",
  "14:00-15:30",
  "17:00-18:30",
  "18:30-20:00",
  "20:00-21:30",
];

export const todayISO = () => new Date().toISOString().slice(0, 10);
