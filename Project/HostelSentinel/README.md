# HostelSentinel React

React + Vite + Tailwind CSS app for tracking hostel gate in/out movements and curfew compliance.

## Run

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## What changed in this pass

**Bug fixes**
- `package.json`: `build` script ran `vite` (dev server) instead of `vite build`, so a production build never actually built anything.
- State was mutated directly on class instances (`student.status = 'OUT'` before `setState`), which is unsafe in React and breaks once data needs to be serialized (e.g. to `localStorage`). Student records are now plain, immutable objects.
- The toast notification used an untracked `setTimeout`, so two notifications firing close together could cause the second one to disappear early. Replaced with a `useEffect` keyed on the toast, so each toast reliably gets its own 4-second window.
- The movement time field was a free-text input; a malformed value (e.g. "abc") silently fell back to "ON-TIME" instead of surfacing an error. It's now a native `<input type="time">`, which only ever produces a valid `HH:MM` value.

**Improvements**
- Added a **Dashboard** tab: total residents, currently in/out, late-entry count, and per-wing occupancy at a glance.
- Data (students + gate logs) now persists to `localStorage`, so a page refresh no longer wipes out the day's activity. A "Reset demo data" action is available on the Dashboard.
- Removed the unused `Student` / `HostelStudent` class hierarchy (dead code with a method, `showInfo()`, that was never called) in favor of plain data objects — simpler, and safe to persist as JSON.
- Split non-UI logic out of `App.jsx` into `src/lib/curfew.js`, `src/lib/storage.js`, and `src/data/seedData.js` for readability.
- Removed the numbered tab labels ("1. Gate In/Out", "2. ...") since the tabs aren't a sequential flow.
- Added a favicon and meta description to `index.html`.
- Added a `.gitignore` (previously missing).

## Project structure

```
src/
  App.jsx           Views and tab navigation
  main.jsx          React entry point
  index.css         Tailwind base styles
  data/seedData.js  Demo residents, gate logs, block list
  lib/curfew.js     Curfew rule + time helpers
  lib/storage.js    localStorage persistence helpers
```
