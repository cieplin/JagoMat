// Self-check tests for silent activity tracker, report aggregation, and strict UI invisibility of raport.html.
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const JagoTracker = require("../modules/shared-tracker.js");

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

(async () => {
  // 1. Verify student browser queues and flushes exercise events cleanly
  const studentStore = createMemoryStorage();
  const postedBatches = [];
  const mockFetch = async (url, opts) => {
    postedBatches.push({ url, body: JSON.parse(opts.body), headers: opts.headers });
    return { ok: true, json: async () => ({ ok: true, saved: 1 }) };
  };

  const attempt = JagoTracker.createAttemptTracker("mnozenie-dzielenie", "Mnożenie i dzielenie", {
    storage: studentStore,
    skipAutoFlush: true
  });

  attempt.startExercise("recall", "1 1/2 : 3/4");
  attempt.recordMistake("recall", "1 1/2 : 3/4", 2);
  attempt.recordMistake("recall", "1 1/2 : 3/4", 2);
  attempt.recordHint("recall", "1 1/2 : 3/4", 3);
  const tracked = attempt.completeExercise("recall", "1 1/2 : 3/4", "1 1/2 : 3/4 = 2");

  assert.strictEqual(tracked.queued, true, "Student event must be queued");
  assert.strictEqual(tracked.event.mistakes, "Krok 2 (2×)");
  assert.strictEqual(tracked.event.hints, "Krok 3");

  const flushRes = await JagoTracker.flushQueue({
    storage: studentStore,
    fetchFn: mockFetch,
    webhookUrl: "https://script.google.com/macros/s/mock/exec"
  });
  assert.strictEqual(flushRes.sent, 1, "Queued event must flush to webhook");
  assert.strictEqual(flushRes.pending, 0, "Queue must be empty after flush");
  assert.strictEqual(
    postedBatches[0].headers["Content-Type"],
    "text/plain;charset=utf-8",
    "Must use text/plain to avoid Google Apps Script CORS preflight failure"
  );

  // 2. Verify Teacher Device exclusion (clicking exercises on Tata's browser never pollutes Jagoda's stats)
  const teacherStore = createMemoryStorage();
  JagoTracker.setTeacherDevice(true, teacherStore);
  assert.strictEqual(JagoTracker.isTeacherDevice(teacherStore), true);

  const ignored = JagoTracker.trackEvent(
    { moduleId: "wspolny-mianownik", eventType: "exercise_completed", exercise: "1/2 + 1/3 = 5/6" },
    { storage: teacherStore, skipAutoFlush: true }
  );
  assert.strictEqual(ignored.queued, false, "Teacher device clicks must be ignored by default");
  assert.strictEqual(ignored.skippedReason, "TEACHER_DEVICE");

  // Explicit test ping from raport.html is allowed and tagged [TEST TATY]
  const testPing = JagoTracker.trackEvent(
    { moduleId: "wspolny-mianownik", eventType: "test_ping", exercise: "Test" },
    { storage: teacherStore, allowTeacherTest: true, skipAutoFlush: true }
  );
  assert.strictEqual(testPing.queued, true);
  assert.ok(testPing.event.deviceId.includes("[TEST TATY]"));

  // 3. Verify report summary aggregation and [TEST TATY] filtering
  const nowIso = "2026-12-10T15:30:00.000Z";
  const sampleEvents = [
    {
      timestampIso: "2026-12-10T15:10:00.000Z",
      moduleId: "wspolny-mianownik",
      moduleName: "Wspólny mianownik",
      mode: "guided",
      eventType: "exercise_completed",
      exercise: "2/3 + 1/2 = 1 1/6",
      durationSec: 60,
      mistakes: "Krok 5 (1×)",
      hints: "Brak",
      deviceId: "dev-jagoda"
    },
    {
      timestampIso: "2026-12-10T15:20:00.000Z",
      moduleId: "mnozenie-dzielenie",
      moduleName: "Mnożenie i dzielenie",
      mode: "recall",
      eventType: "exercise_completed",
      exercise: "1 1/2 : 3/4 = 2",
      durationSec: 90,
      mistakes: "Krok 2 (2×)",
      hints: "Krok 3",
      deviceId: "dev-jagoda"
    },
    testPing.event
  ];

  const summary = JagoTracker.summarizeEvents(sampleEvents, { now: nowIso, includeTests: false });
  assert.strictEqual(summary.totalCompleted, 2);
  assert.strictEqual(summary.todayCount, 2);
  assert.strictEqual(summary.byModule["wspolny-mianownik"].completed, 1);
  assert.strictEqual(summary.byModule["mnozenie-dzielenie"].completed, 1);
  assert.strictEqual(summary.troubleSteps[0].moduleId, "mnozenie-dzielenie");
  assert.strictEqual(summary.troubleSteps[0].step, 2, "Top bottleneck step should be Step 2 (2 mistakes)");

  // 4. Verify raport.html script parses cleanly AND is completely invisible in index.html & student/teacher UIs
  const rootDir = path.join(__dirname, "..");
  const raportHtml = fs.readFileSync(path.join(rootDir, "modules", "raport.html"), "utf8");
  const raportInline = raportHtml.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(raportInline, "raport.html inline script must exist");
  new Function(raportInline[1]);

  const publicFiles = [
    "index.html",
    "modules/tablica-ulamki.html",
    "modules/tablica-mnozenie-dzielenie.html",
    "modules/tablica-dziesietne-dodawanie-odejmowanie.html",
    "modules/tablica-dziesietne-mnozenie-dzielenie.html",
    "modules/jagoda-wspolny-mianownik.html",
    "modules/jagoda-mnozenie-dzielenie.html",
    "modules/jagoda-dziesietne-dodawanie-odejmowanie.html",
    "modules/jagoda-dziesietne-mnozenie-dzielenie.html"
  ];
  publicFiles.forEach((relPath) => {
    const content = fs.readFileSync(path.join(rootDir, relPath), "utf8");
    assert.ok(
      !content.includes("raport.html"),
      `${relPath} must NEVER contain any link or mention of raport.html`
    );
  });

  // 5. Verify Google Apps Script file contains the created Google Sheet ID and all 4 student module IDs
  const gasCode = fs.readFileSync(path.join(rootDir, "scripts", "google-apps-script-raport.gs"), "utf8");
  assert.ok(
    gasCode.includes(JagoTracker.SPREADSHEET_ID),
    "Apps Script webhook must be pre-configured with Tata's created Google Sheet ID"
  );
  [
    "wspolny-mianownik",
    "mnozenie-dzielenie",
    "dziesietne-dodawanie-odejmowanie",
    "dziesietne-mnozenie-dzielenie"
  ].forEach((modId) => {
    assert.ok(gasCode.includes(`"${modId}"`), `Apps Script ALLOWED_MODULES must include ${modId}`);
  });

  console.log("ALL_TRACKER_AND_REPORT_CHECKS_PASSED");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
