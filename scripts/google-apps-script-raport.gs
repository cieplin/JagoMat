/**
 * Google Apps Script Webhook dla JagoMat (Raport Ćwiczeń Jagody)
 *
 * Powiązany Arkusz Google (już utworzony i sformatowany):
 * https://docs.google.com/spreadsheets/d/1Ho2jY5lzbxcaJikjJRp0iSEE_mAb6CZZXHmdWMS2lqE/edit
 *
 * Instrukcja wdrożenia (1 minuta):
 * 1. Otwórz powyższy Arkusz Google -> menu Rozszerzenia -> Apps Script.
 * 2. Wklej cały poniższy kod w miejsce domyślnego pliku Code.gs.
 * 3. Zmień wartość stałej REPORT_PIN poniżej na swój prywatny PIN/hasło (np. "8492").
 * 4. Kliknij "Wdróż" -> "Nowe wdrożenie" -> Typ: "Aplikacja internetowa":
 *      - Wykonaj jako: "Ja"
 *      - Kto ma dostęp: "Każdy" (wymagane, aby przeglądarka Jagody na GitHub Pages mogła wysłać zapis bez logowania; odczyt raportu chroni REPORT_PIN).
 * 5. Skopiuj wygenerowany adres URL (kończący się na /exec) i wpisz go w DEFAULT_WEBHOOK_URL w modules/shared-tracker.js
 *    (oraz wklej w modules/raport.html).
 */

const SPREADSHEET_ID = "1Ho2jY5lzbxcaJikjJRp0iSEE_mAb6CZZXHmdWMS2lqE";
const SHEET_NAME = "Zdarzenia";
const REPORT_PIN = "USTAW_SWOJ_PIN"; // <-- USTAW TUTAJ SWÓJ TAJNY PIN LUB HASŁO

const ALLOWED_MODULES = {
  "wspolny-mianownik": true,
  "mnozenie-dzielenie": true,
  "dziesietne-dodawanie-odejmowanie": true,
  "dziesietne-mnozenie-dzielenie": true
};

const ALLOWED_EVENTS = {
  "exercise_completed": true,
  "watch_completed": true,
  "mode_opened": true,
  "test_ping": true
};

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getTargetSheet_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow([
      "Data i czas",
      "Timestamp ISO",
      "Moduł ID",
      "Nazwa modułu",
      "Tryb",
      "Zdarzenie",
      "Przykład",
      "Czas (s)",
      "Pomyłki (kroki)",
      "Podpowiedzi (kroki)",
      "Sesja / Urządzenie"
    ]);
  }
  return sheet;
}

function sanitizeText_(val, maxLen) {
  const s = String(val === undefined || val === null ? "" : val).trim();
  // Prevent formula injection in spreadsheet cells
  const safe = /^[=+\-@]/.test(s) ? "'" + s : s;
  return safe.slice(0, maxLen || 160);
}

/**
 * Odbiór cichych zdarzeń z modułów Jagody (POST text/plain JSON - bez CORS preflight).
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: "EMPTY_BODY" });
    }
    const body = JSON.parse(e.postData.contents);
    const events = Array.isArray(body.events) ? body.events.slice(0, 50) : [];
    if (events.length === 0) {
      return jsonResponse({ ok: true, saved: 0 });
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const sheet = getTargetSheet_();
      const rowsToAppend = [];

      for (let i = 0; i < events.length; i++) {
        const ev = events[i] || {};
        const modId = String(ev.moduleId || "");
        const evType = String(ev.eventType || "");
        if (!ALLOWED_MODULES[modId] || !ALLOWED_EVENTS[evType]) {
          continue;
        }

        const iso = sanitizeText_(ev.timestampIso || new Date().toISOString(), 40);
        const warsawDt = ev.localDateTime
          ? sanitizeText_(ev.localDateTime, 32)
          : Utilities.formatDate(new Date(), "Europe/Warsaw", "yyyy-MM-dd HH:mm:ss");

        rowsToAppend.push([
          warsawDt,
          iso,
          sanitizeText_(modId, 40),
          sanitizeText_(ev.moduleName || modId, 60),
          sanitizeText_(ev.mode || "guided", 24),
          sanitizeText_(evType, 32),
          sanitizeText_(ev.exercise || "—", 120),
          Math.max(0, Math.min(3600, Number(ev.durationSec) || 0)),
          sanitizeText_(ev.mistakes || "Brak", 140),
          sanitizeText_(ev.hints || "Brak", 140),
          sanitizeText_(ev.deviceId || "unknown", 60)
        ]);
      }

      if (rowsToAppend.length > 0) {
        const startRow = sheet.getLastRow() + 1;
        sheet.getRange(startRow, 1, rowsToAppend.length, 11).setValues(rowsToAppend);
      }

      return jsonResponse({ ok: true, saved: rowsToAppend.length });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

/**
 * Odczyt raportu w ukrytym panelu modules/raport.html (chroniony REPORT_PIN).
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const pin = String(params.pin || "");
    if (!REPORT_PIN || REPORT_PIN === "USTAW_SWOJ_PIN") {
      return jsonResponse({ ok: false, error: "PIN_NOT_CONFIGURED_IN_SCRIPT" });
    }
    if (pin !== REPORT_PIN) {
      return jsonResponse({ ok: false, error: "INVALID_PIN" });
    }

    const limit = Math.max(10, Math.min(1000, Number(params.limit) || 300));
    const sheet = getTargetSheet_();
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return jsonResponse({ ok: true, events: [] });
    }

    const numRows = Math.min(limit, lastRow - 1);
    const startRow = lastRow - numRows + 1;
    const values = sheet.getRange(startRow, 1, numRows, 11).getValues();

    const events = values.map(function (row, idx) {
      let localDt = row[0];
      if (Object.prototype.toString.call(localDt) === "[object Date]") {
        localDt = Utilities.formatDate(localDt, "Europe/Warsaw", "yyyy-MM-dd HH:mm:ss");
      }
      return {
        rowNumber: startRow + idx,
        localDateTime: String(localDt || ""),
        timestampIso: String(row[1] || ""),
        moduleId: String(row[2] || ""),
        moduleName: String(row[3] || ""),
        mode: String(row[4] || ""),
        eventType: String(row[5] || ""),
        exercise: String(row[6] || ""),
        durationSec: Number(row[7]) || 0,
        mistakes: String(row[8] || "Brak"),
        hints: String(row[9] || "Brak"),
        deviceId: String(row[10] || "")
      };
    });

    return jsonResponse({ ok: true, events: events });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}
