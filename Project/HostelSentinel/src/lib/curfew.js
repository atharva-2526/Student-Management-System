// Curfew rule: any IN entry recorded after 09:00 PM (21:00) is LATE.
export const CURFEW_HOUR = 21;
export const CURFEW_LABEL = '9:00 PM';

/**
 * Classify a movement time against the curfew rule.
 * Accepts a strict "HH:MM" 24-hour string (which is what <input type="time">
 * always returns). Anything malformed falls back to 'ON-TIME' rather than
 * throwing, so a bad value never blocks the gate log.
 */
export function checkCurfew(timeStr) {
  if (typeof timeStr !== 'string' || !/^\d{2}:\d{2}$/.test(timeStr)) {
    return 'ON-TIME';
  }
  const [hour, minute] = timeStr.split(':').map(Number);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return 'ON-TIME';
  return hour > CURFEW_HOUR || (hour === CURFEW_HOUR && minute > 0) ? 'LATE' : 'ON-TIME';
}

export function getNowTimeString() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}
