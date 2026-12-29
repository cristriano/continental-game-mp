// Centralized startup cleanup/interval registry (E10).
//
// Modules register their periodic cleanup tasks here instead of creating
// module-level setInterval calls. server.js calls startCleanup() once at
// startup, after all modules have been imported (and therefore registered).
//
// Guarantees:
// - startCleanup() is idempotent: repeated calls never create duplicate timers.
// - registerCleanupTask() dedupes by name and arms immediately if cleanup has
//   already started, so import order does not matter.
// - Every timer is unref()'d so it never keeps the process alive.
// - stopCleanup() exists for tests.
//
// Scope note: this centralizes the module-level startup intervals only. The
// per-room turnTimers/disconnectTimers maps in gameSocket are a separate,
// not-yet-approved finding and are intentionally NOT touched here.

const tasks = new Map(); // name -> { fn, intervalMs, timer }
let started = false;

function armTask(task) {
  if (task.timer) return; // never arm the same task twice
  task.timer = setInterval(task.fn, task.intervalMs);
  task.timer.unref?.();
}

export function registerCleanupTask(name, fn, intervalMs) {
  if (tasks.has(name)) return; // dedupe: the same task is never registered twice
  const task = { fn, intervalMs, timer: null };
  tasks.set(name, task);
  if (started) armTask(task);
}

export function startCleanup() {
  if (started) return cleanupStatus(); // idempotent: no duplicate timers
  started = true;
  for (const task of tasks.values()) armTask(task);
  return cleanupStatus();
}

export function stopCleanup() {
  for (const task of tasks.values()) {
    if (task.timer) clearInterval(task.timer);
    task.timer = null;
  }
  started = false;
}

export function cleanupStatus() {
  return [...tasks.entries()].map(([name, t]) => ({
    name,
    intervalMs: t.intervalMs,
    running: !!t.timer,
  }));
}
