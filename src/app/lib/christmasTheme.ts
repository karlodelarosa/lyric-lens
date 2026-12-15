// January 1, 2027, 00:00 Asia/Manila (UTC+08:00, no DST).
export const CHRISTMAS_EXPIRES_AT = Date.parse("2027-01-01T00:00:00+08:00");

export function isChristmasActive(now = Date.now()) {
  return now < CHRISTMAS_EXPIRES_AT;
}
