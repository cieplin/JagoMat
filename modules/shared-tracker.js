// Silent activity tracker and report aggregator for JagoMat student modules.
// Buffers exercise progress locally in localStorage and syncs in the background
// to a Google Apps Script webhook connected to the parent's private Google Sheet.
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.JagoTracker = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // Target private Google Spreadsheet created for Tata:
  // https://docs.google.com/spreadsheets/d/1Ho2jY5lzbxcaJikjJRp0iSEE_mAb6CZZXHmdWMS2lqE/edit
  const SPREADSHEET_ID = "1Ho2jY5lzbxcaJikjJRp0iSEE_mAb6CZZXHmdWMS2lqE";

  // Deployed Google Apps Script Web App URL (/exec) for silent background sync across devices.
  const DEFAULT_WEBHOOK_URL =
    "https://script.google.com/macros/s/AKfycbyh5rC3FKLLIkLe-buPKP67ffflVTNmdfyDPRwV-zw5t46kfxJa2-sUEiqhjHroKOgAoA/exec";

  const STORAGE_KEYS = {
    QUEUE: "jagoda_activity_queue_v1",
    HISTORY: "jagoda_activity_history_v1",
    WEBHOOK_OVERRIDE: "jagoda_tracker_webhook_v1",
    TEACHER_DEVICE: "jagoda_teacher_device_v1",
    DEVICE_ID: "jagoda_device_id_v1"
  };

  const MAX_QUEUE_SIZE = 500;
  const MAX_HISTORY_SIZE = 500;

  function getStorage(customStorage) {
    if (customStorage) return customStorage;
    try {
      if (typeof localStorage !== "undefined") return localStorage;
    } catch {
      // Ignore restricted storage environments
    }
    return null;
  }

  function readJson(storage, key, fallback) {
    if (!storage) return fallback;
    try {
      const raw = storage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(storage, key, value) {
    if (!storage) return;
    try {
      storage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore quota errors
    }
  }

  function getDeviceId(storage) {
    const store = getStorage(storage);
    if (!store) return "dev-ephemeral";
    try {
      let id = store.getItem(STORAGE_KEYS.DEVICE_ID);
      if (!id) {
        const rand = Math.random().toString(36).slice(2, 8);
        id = `dev-${rand}`;
        store.setItem(STORAGE_KEYS.DEVICE_ID, id);
      }
      return id;
    } catch {
      return "dev-ephemeral";
    }
  }

  function isTeacherDevice(storage) {
    const store = getStorage(storage);
    if (!store) return false;
    try {
      return store.getItem(STORAGE_KEYS.TEACHER_DEVICE) === "1";
    } catch {
      return false;
    }
  }

  function setTeacherDevice(enabled, storage) {
    const store = getStorage(storage);
    if (!store) return;
    try {
      if (enabled) {
        store.setItem(STORAGE_KEYS.TEACHER_DEVICE, "1");
      } else {
        store.removeItem(STORAGE_KEYS.TEACHER_DEVICE);
      }
    } catch {
      // Ignore storage errors
    }
  }

  function getWebhookUrl(storage) {
    const store = getStorage(storage);
    if (store) {
      try {
        const override = (store.getItem(STORAGE_KEYS.WEBHOOK_OVERRIDE) || "").trim();
        if (override) return override;
      } catch {
        // Fall through to default
      }
    }
    return DEFAULT_WEBHOOK_URL.trim();
  }

  function setWebhookUrl(url, storage) {
    const store = getStorage(storage);
    if (!store) return;
    try {
      const clean = String(url || "").trim();
      if (clean) {
        store.setItem(STORAGE_KEYS.WEBHOOK_OVERRIDE, clean);
      } else {
        store.removeItem(STORAGE_KEYS.WEBHOOK_OVERRIDE);
      }
    } catch {
      // Ignore storage errors
    }
  }

  function formatWarsawDateTime(isoString) {
    try {
      const d = isoString ? new Date(isoString) : new Date();
      const fmt = new Intl.DateTimeFormat("sv-SE", {
        timeZone: "Europe/Warsaw",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      });
      return fmt.format(d);
    } catch {
      return new Date().toISOString().replace("T", " ").slice(0, 19);
    }
  }

  function formatMistakesMap(mistakesByStep) {
    const entries = Object.entries(mistakesByStep || {})
      .filter(([, count]) => Number(count) > 0)
      .sort(([a], [b]) => Number(a) - Number(b));
    if (entries.length === 0) return "Brak";
    return entries.map(([step, count]) => `Krok ${step} (${count}×)`).join(", ");
  }

  function formatHintsSet(hintsIterable) {
    const arr = Array.from(hintsIterable || [])
      .map(Number)
      .filter((n) => Number.isFinite(n) && n > 0)
      .sort((a, b) => a - b);
    if (arr.length === 0) return "Brak";
    return arr.map((step) => `Krok ${step}`).join(", ");
  }

  let flushInFlight = false;

  async function flushQueue(options = {}) {
    const store = getStorage(options.storage);
    const fetchFn = options.fetchFn || (typeof fetch === "function" ? fetch : null);
    const webhookUrl = options.webhookUrl || getWebhookUrl(store);

    if (!store || !fetchFn || !webhookUrl || flushInFlight) {
      return { sent: 0, pending: store ? readJson(store, STORAGE_KEYS.QUEUE, []).length : 0 };
    }

    const queue = readJson(store, STORAGE_KEYS.QUEUE, []);
    if (!Array.isArray(queue) || queue.length === 0) {
      return { sent: 0, pending: 0 };
    }

    const batch = queue.slice(0, 40);
    flushInFlight = true;
    try {
      // Use text/plain to keep this a CORS simple request (avoids OPTIONS preflight on Google Apps Script).
      const response = await fetchFn(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "append", events: batch }),
        redirect: "follow"
      });
      if (!response.ok) {
        return { sent: 0, pending: queue.length, error: `HTTP_${response.status}` };
      }
      const data = await response.json().catch(() => ({ ok: false, error: "WEBHOOK_ACCESS_DENIED_OR_HTML" }));
      if (!data || data.ok !== true) {
        return { sent: 0, pending: queue.length, error: (data && data.error) || "REMOTE_ERROR" };
      }
      const sentIds = new Set(batch.map((ev) => ev.eventId));
      const currentQueue = readJson(store, STORAGE_KEYS.QUEUE, []);
      const remaining = currentQueue.filter((ev) => !sentIds.has(ev.eventId));
      writeJson(store, STORAGE_KEYS.QUEUE, remaining);
      return { sent: batch.length, pending: remaining.length };
    } catch (err) {
      return { sent: 0, pending: queue.length, error: err && err.message ? err.message : "NETWORK_ERROR" };
    } finally {
      flushInFlight = false;
    }
  }

  function trackEvent(payload, options = {}) {
    const store = getStorage(options.storage);
    const allowTeacherTest = Boolean(options.allowTeacherTest);

    if (isTeacherDevice(store) && !allowTeacherTest) {
      return { queued: false, skippedReason: "TEACHER_DEVICE" };
    }

    const nowIso = payload.timestampIso || new Date().toISOString();
    const baseDevice = getDeviceId(store);
    const event = {
      eventId: payload.eventId || `ev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      localDateTime: payload.localDateTime || formatWarsawDateTime(nowIso),
      timestampIso: nowIso,
      moduleId: String(payload.moduleId || "unknown"),
      moduleName: String(payload.moduleName || payload.moduleId || "Moduł"),
      mode: String(payload.mode || "guided"),
      eventType: String(payload.eventType || "exercise_completed"),
      exercise: String(payload.exercise || ""),
      durationSec: Math.max(0, Math.min(3600, Math.round(Number(payload.durationSec) || 0))),
      mistakes: String(payload.mistakes || "Brak"),
      hints: String(payload.hints || "Brak"),
      deviceId: allowTeacherTest ? `${baseDevice} [TEST TATY]` : baseDevice
    };

    if (store) {
      const queue = readJson(store, STORAGE_KEYS.QUEUE, []);
      queue.push(event);
      if (queue.length > MAX_QUEUE_SIZE) {
        queue.splice(0, queue.length - MAX_QUEUE_SIZE);
      }
      writeJson(store, STORAGE_KEYS.QUEUE, queue);

      const history = readJson(store, STORAGE_KEYS.HISTORY, []);
      history.push(event);
      if (history.length > MAX_HISTORY_SIZE) {
        history.splice(0, history.length - MAX_HISTORY_SIZE);
      }
      writeJson(store, STORAGE_KEYS.HISTORY, history);
    }

    if (!options.skipAutoFlush) {
      flushQueue({ storage: store, fetchFn: options.fetchFn, webhookUrl: options.webhookUrl });
    }

    return { queued: true, event };
  }

  // Per-module session helper attached to student modules.
  function createAttemptTracker(moduleId, moduleName, trackerOptions = {}) {
    const activeByMode = {};
    const openedModesInSession = new Set();

    function ensureSession(mode, exerciseLabel) {
      const key = `${mode}::${exerciseLabel}`;
      if (!activeByMode[mode] || activeByMode[mode].key !== key) {
        activeByMode[mode] = {
          key,
          exerciseLabel,
          startedAtMs: Date.now(),
          mistakesByStep: {},
          hintsSet: new Set(),
          completedSent: false
        };
      }
      return activeByMode[mode];
    }

    return {
      openMode(mode) {
        if (openedModesInSession.has(mode)) return;
        openedModesInSession.add(mode);
        trackEvent(
          {
            moduleId,
            moduleName,
            mode,
            eventType: "mode_opened",
            exercise: "—",
            durationSec: 0,
            mistakes: "Brak",
            hints: "Brak"
          },
          trackerOptions
        );
      },

      startExercise(mode, exerciseLabel) {
        activeByMode[mode] = {
          key: `${mode}::${exerciseLabel}`,
          exerciseLabel,
          startedAtMs: Date.now(),
          mistakesByStep: {},
          hintsSet: new Set(),
          completedSent: false
        };
      },

      recordMistake(mode, exerciseLabel, stepNumber) {
        const sess = ensureSession(mode, exerciseLabel);
        const s = Number(stepNumber) || 1;
        sess.mistakesByStep[s] = (sess.mistakesByStep[s] || 0) + 1;
      },

      recordHint(mode, exerciseLabel, stepNumber) {
        const sess = ensureSession(mode, exerciseLabel);
        const s = Number(stepNumber) || 1;
        sess.hintsSet.add(s);
      },

      completeExercise(mode, exerciseLabel, finalEquationLabel) {
        const sess = ensureSession(mode, exerciseLabel);
        if (sess.completedSent) return null;
        sess.completedSent = true;
        const elapsedSec = Math.max(1, Math.min(1800, Math.round((Date.now() - sess.startedAtMs) / 1000)));
        return trackEvent(
          {
            moduleId,
            moduleName,
            mode,
            eventType: "exercise_completed",
            exercise: finalEquationLabel || exerciseLabel,
            durationSec: elapsedSec,
            mistakes: formatMistakesMap(sess.mistakesByStep),
            hints: formatHintsSet(sess.hintsSet)
          },
          trackerOptions
        );
      },

      completeWatch(exerciseLabel) {
        return trackEvent(
          {
            moduleId,
            moduleName,
            mode: "watch",
            eventType: "watch_completed",
            exercise: exerciseLabel,
            durationSec: 0,
            mistakes: "Brak",
            hints: "Brak"
          },
          trackerOptions
        );
      }
    };
  }

  // Parse step mentions like "Krok 2 (1×), Krok 4 (2×)" or "Krok 3" into step->count pairs.
  function parseStepMentions(str) {
    if (!str || str === "Brak" || str === "—") return [];
    const results = [];
    const regex = /Krok\s+(\d+)(?:\s*\((\d+)[×x]?\))?/gi;
    let m;
    while ((m = regex.exec(String(str))) !== null) {
      results.push({
        step: Number(m[1]),
        count: m[2] ? Number(m[2]) : 1
      });
    }
    return results;
  }

  // Pure aggregation helper for raport.html dashboard.
  function summarizeEvents(rawEvents, options = {}) {
    const includeTests = Boolean(options.includeTests);
    const now = options.now ? new Date(options.now) : new Date();
    const todayPrefix = formatWarsawDateTime(now.toISOString()).slice(0, 10);
    const sevenDaysAgoMs = now.getTime() - 7 * 24 * 3600 * 1000;

    const cleanEvents = (Array.isArray(rawEvents) ? rawEvents : [])
      .filter((ev) => ev && typeof ev === "object")
      .filter((ev) => includeTests || !String(ev.deviceId || "").includes("[TEST TATY]"))
      .map((ev) => {
        const iso = ev.timestampIso || "";
        const localDt = ev.localDateTime || (iso ? formatWarsawDateTime(iso) : "");
        return {
          ...ev,
          localDateTime: localDt,
          dateOnly: localDt.slice(0, 10),
          durationSec: Number(ev.durationSec) || 0
        };
      })
      .sort((a, b) => String(b.timestampIso || b.localDateTime).localeCompare(String(a.timestampIso || a.localDateTime)));

    const completed = cleanEvents.filter((ev) => ev.eventType === "exercise_completed");
    const watchCompleted = cleanEvents.filter((ev) => ev.eventType === "watch_completed");

    const todayCompleted = completed.filter((ev) => ev.dateOnly === todayPrefix);
    const weekCompleted = completed.filter((ev) => {
      const t = Date.parse(ev.timestampIso || "");
      return Number.isFinite(t) ? t >= sevenDaysAgoMs : ev.dateOnly === todayPrefix;
    });

    const totalSec = completed.reduce((acc, ev) => acc + (Number(ev.durationSec) || 0), 0);
    const weekSec = weekCompleted.reduce((acc, ev) => acc + (Number(ev.durationSec) || 0), 0);

    const byModule = {
      "wspolny-mianownik": { name: "Wspólny mianownik (+ / −)", completed: 0, withMistakes: 0 },
      "mnozenie-dzielenie": { name: "Mnożenie i dzielenie (· / :)", completed: 0, withMistakes: 0 },
      "dziesietne-dodawanie-odejmowanie": { name: "Dziesiętne (+ / −)", completed: 0, withMistakes: 0 },
      "dziesietne-mnozenie-dzielenie": { name: "Dziesiętne (· / :)", completed: 0, withMistakes: 0 }
    };

    const byMode = { watch: watchCompleted.length, guided: 0, recall: 0 };
    const stepTroubleMap = {};
    const dailyMap = {};

    completed.forEach((ev) => {
      if (!byModule[ev.moduleId]) {
        byModule[ev.moduleId] = { name: ev.moduleName || ev.moduleId, completed: 0, withMistakes: 0 };
      }
      byModule[ev.moduleId].completed += 1;
      if (ev.mistakes && ev.mistakes !== "Brak") {
        byModule[ev.moduleId].withMistakes += 1;
      }

      if (ev.mode === "guided") byMode.guided += 1;
      if (ev.mode === "recall") byMode.recall += 1;

      const day = ev.dateOnly || "Nieznana data";
      if (!dailyMap[day]) {
        dailyMap[day] = { date: day, completed: 0, durationSec: 0, cleanCount: 0 };
      }
      dailyMap[day].completed += 1;
      dailyMap[day].durationSec += ev.durationSec;
      if ((!ev.mistakes || ev.mistakes === "Brak") && (!ev.hints || ev.hints === "Brak")) {
        dailyMap[day].cleanCount += 1;
      }

      parseStepMentions(ev.mistakes).forEach(({ step, count }) => {
        const key = `${ev.moduleId}::${step}`;
        if (!stepTroubleMap[key]) {
          stepTroubleMap[key] = {
            moduleId: ev.moduleId,
            moduleName: byModule[ev.moduleId].name,
            step,
            mistakes: 0,
            hints: 0
          };
        }
        stepTroubleMap[key].mistakes += count;
      });

      parseStepMentions(ev.hints).forEach(({ step, count }) => {
        const key = `${ev.moduleId}::${step}`;
        if (!stepTroubleMap[key]) {
          stepTroubleMap[key] = {
            moduleId: ev.moduleId,
            moduleName: byModule[ev.moduleId].name,
            step,
            mistakes: 0,
            hints: 0
          };
        }
        stepTroubleMap[key].hints += count;
      });
    });

    const troubleSteps = Object.values(stepTroubleMap).sort(
      (a, b) => b.mistakes * 2 + b.hints - (a.mistakes * 2 + a.hints)
    );

    const dailySummary = Object.values(dailyMap).sort((a, b) => b.date.localeCompare(a.date));

    const latestEvent = cleanEvents[0] || null;
    let verdict = "Brak zapisanych ćwiczeń Jagody.";
    let verdictTone = "neutral";

    if (todayCompleted.length > 0) {
      verdict = `Jagoda ćwiczyła dzisiaj (${latestEvent.localDateTime.slice(11, 16)}) — ukończyła dziś ${todayCompleted.length} zadań (${weekCompleted.length} w ostatnich 7 dniach).`;
      verdictTone = "ok";
    } else if (weekCompleted.length > 0 && latestEvent) {
      verdict = `Ostatnia aktywność: ${latestEvent.localDateTime.slice(0, 16)} — w ostatnich 7 dniach ukończyła ${weekCompleted.length} zadań.`;
      verdictTone = "ok";
    } else if (latestEvent) {
      verdict = `Ostatni ślad aktywności: ${latestEvent.localDateTime.slice(0, 16)} (brak ukończonych zadań w ostatnich 7 dniach).`;
      verdictTone = "warn";
    }

    return {
      verdict,
      verdictTone,
      lastActivity: latestEvent ? latestEvent.localDateTime : null,
      todayCount: todayCompleted.length,
      weekCount: weekCompleted.length,
      totalCompleted: completed.length,
      watchCompleted: watchCompleted.length,
      totalMinutes: Math.round((totalSec / 60) * 10) / 10,
      weekMinutes: Math.round((weekSec / 60) * 10) / 10,
      byModule,
      byMode,
      troubleSteps,
      dailySummary,
      completedList: completed,
      allEvents: cleanEvents
    };
  }

  // Auto-flush pending events when browser comes back online or page Loads
  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    window.addEventListener("online", () => {
      flushQueue();
    });
    window.addEventListener("load", () => {
      flushQueue();
    });
  }

  return {
    SPREADSHEET_ID,
    DEFAULT_WEBHOOK_URL,
    STORAGE_KEYS,
    getDeviceId,
    isTeacherDevice,
    setTeacherDevice,
    getWebhookUrl,
    setWebhookUrl,
    formatWarsawDateTime,
    formatMistakesMap,
    formatHintsSet,
    trackEvent,
    flushQueue,
    createAttemptTracker,
    summarizeEvents
  };
});
