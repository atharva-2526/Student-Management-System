// Thin, defensive wrapper around localStorage so the app degrades gracefully
// in private browsing or when storage is unavailable/full, instead of crashing.
const STUDENTS_KEY = 'hostelSentinel.students.v1';
const LOGS_KEY = 'hostelSentinel.logs.v1';

function safeParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function safeGet(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    return safeParse(window.localStorage.getItem(key), fallback);
  } catch {
    return fallback;
  }
}

function safeSet(key, value) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota exceeded or storage disabled - fail silently, app still works in-memory.
  }
}

export const loadStudents = (fallback) => safeGet(STUDENTS_KEY, fallback);
export const saveStudents = (students) => safeSet(STUDENTS_KEY, students);
export const loadLogs = (fallback) => safeGet(LOGS_KEY, fallback);
export const saveLogs = (logs) => safeSet(LOGS_KEY, logs);

export function clearHostelData() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STUDENTS_KEY);
    window.localStorage.removeItem(LOGS_KEY);
  } catch {
    // ignore
  }
}
