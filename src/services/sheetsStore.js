// ─────────────────────────────────────────────────────────────
// Google Sheets Single-Source-of-Truth Data Store
//
// Pure JavaScript (no React Native / Expo imports) so the same
// module runs on iOS, Android, Web, and Node test suites.
// ─────────────────────────────────────────────────────────────

export const SHEETS_SPREADSHEET_NAME = "WinnieApp_Data";

export const TABLE_COLUMNS = {
  profile: ["email", "name", "gender", "updated_at"],
  expenses: ["id", "date", "type", "category_id", "title", "amount", "note", "exclude_from_reports"],
  expense_breakdown_items: ["id", "expense_id", "label", "amount", "sort_order"],
  tags: ["id", "kind", "name", "usage_count"],
  rituals: ["id", "name", "emoji", "sort_order"],
  ritual_logs: ["date", "ritual_id", "completed"],
  daily_checkins: ["date", "studied", "ate_healthy"],
  period_days: ["date"],
  learning_notes: ["id", "date", "body", "created_at", "updated_at"],
  notes: ["id", "title", "body", "created_at", "updated_at"],
  buy_items: ["id", "title", "completed", "price_min", "price_max", "sort_order", "created_at"],
  tasks: ["id", "title", "description", "due_date", "due_time", "priority", "category", "repeat", "completed", "google_event_id", "created_at"],
  settlements: ["id", "direction", "person", "amount", "note", "settled", "created_at", "linked_expense_id"],
};

export const TABLE_NAMES = Object.keys(TABLE_COLUMNS);

export const DEFAULT_RITUALS = [
  { name: "Exercise", emoji: "🏃", sort_order: 1 },
  { name: "Study", emoji: "📚", sort_order: 2 },
  { name: "Ate Healthy", emoji: "🥗", sort_order: 3 },
];

export const STARTER_TAGS = [
  ["expense", "Food"],
  ["expense", "Transport"],
  ["expense", "Groceries"],
  ["expense", "Shopping"],
  ["expense", "Bills"],
  ["expense", "Health"],
  ["income", "Salary"],
  ["income", "Investments"],
  ["income", "Gift"],
];

const PERIOD_SPAN_DAYS = 5;

export class SheetsError extends Error {
  constructor(code, message, status = null) {
    super(message);
    this.name = "SheetsError";
    this.code = code;
    this.status = status;
  }
}

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function nowISO() {
  return new Date().toISOString();
}

function sqlNow() {
  return new Date().toISOString().slice(0, 19).replace("T", " ");
}

function toISODate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function todayISO() {
  return toISODate(new Date());
}

function addDays(dateStr, delta) {
  const [y, m, d] = String(dateStr).split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + delta);
  return toISODate(date);
}

function toNum(val, fallback = 0) {
  if (val === null || val === undefined || val === "") return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function toNullableId(val) {
  if (val === null || val === undefined || val === "") return null;
  const n = Number(val);
  return Number.isFinite(n) && n !== 0 ? n : null;
}

function toStr(val, fallback = "") {
  if (val === null || val === undefined) return fallback;
  return String(val);
}

function columnLetter(count) {
  let col = "";
  let n = count;
  while (n > 0) {
    const rem = (n - 1) % 26;
    col = String.fromCharCode(65 + rem) + col;
    n = Math.floor((n - 1) / 26);
  }
  return col || "A";
}

function emptyTables() {
  const out = {};
  for (const name of TABLE_NAMES) out[name] = [];
  return out;
}

function normalizeRow(tableName, raw) {
  if (!raw) return null;
  switch (tableName) {
    case "profile":
      return {
        email: normalizeEmail(raw.email),
        name: toStr(raw.name),
        gender: toStr(raw.gender),
        updated_at: toStr(raw.updated_at),
      };
    case "tags":
      return {
        id: toNum(raw.id),
        kind: toStr(raw.kind, "expense"),
        name: toStr(raw.name),
        usage_count: toNum(raw.usage_count, 0),
      };
    case "expenses":
      return {
        id: toNum(raw.id),
        date: toStr(raw.date),
        type: toStr(raw.type, "expense"),
        category_id: toNullableId(raw.category_id),
        title: toStr(raw.title),
        amount: toNum(raw.amount, 0),
        note: toStr(raw.note, ""),
        exclude_from_reports: toNum(raw.exclude_from_reports, 0) ? 1 : 0,
      };
    case "expense_breakdown_items":
      return {
        id: toNum(raw.id),
        expense_id: toNum(raw.expense_id),
        label: toStr(raw.label),
        amount: toNum(raw.amount, 0),
        sort_order: toNum(raw.sort_order, 0),
      };
    case "rituals":
      return {
        id: toNum(raw.id),
        name: toStr(raw.name),
        emoji: toStr(raw.emoji, "✨") || "✨",
        sort_order: toNum(raw.sort_order, 0),
      };
    case "ritual_logs":
      return {
        date: toStr(raw.date),
        ritual_id: toNum(raw.ritual_id),
        completed: toNum(raw.completed, 0) ? 1 : 0,
      };
    case "daily_checkins":
      return {
        date: toStr(raw.date),
        studied: toNum(raw.studied, 0) ? 1 : 0,
        ate_healthy: toNum(raw.ate_healthy, 0) ? 1 : 0,
      };
    case "period_days":
      return {
        date: toStr(raw.date),
      };
    case "learning_notes":
      return {
        id: toNum(raw.id),
        date: toStr(raw.date),
        body: toStr(raw.body),
        created_at: toStr(raw.created_at),
        updated_at: toStr(raw.updated_at),
      };
    case "notes":
      return {
        id: toNum(raw.id),
        title: toStr(raw.title),
        body: toStr(raw.body),
        created_at: toStr(raw.created_at),
        updated_at: toStr(raw.updated_at),
      };
    case "buy_items":
      return {
        id: toNum(raw.id),
        title: toStr(raw.title),
        completed: toNum(raw.completed, 0) ? 1 : 0,
        price_min: toNum(raw.price_min, 0),
        price_max: toNum(raw.price_max, 0),
        sort_order: toNum(raw.sort_order, 0),
        created_at: toStr(raw.created_at),
      };
    case "tasks":
      return {
        id: toNum(raw.id),
        title: toStr(raw.title),
        description: toStr(raw.description, ""),
        due_date: toStr(raw.due_date),
        due_time: toStr(raw.due_time, "09:00") || "09:00",
        priority: toStr(raw.priority, "medium") || "medium",
        category: toStr(raw.category, "General") || "General",
        repeat: toStr(raw.repeat, "none") || "none",
        completed: toNum(raw.completed, 0) ? 1 : 0,
        google_event_id: raw.google_event_id ? toStr(raw.google_event_id) : null,
        created_at: toStr(raw.created_at),
      };
    case "settlements":
      return {
        id: toNum(raw.id),
        direction: toStr(raw.direction, "give"),
        person: toStr(raw.person),
        amount: toNum(raw.amount, 0),
        note: toStr(raw.note, ""),
        settled: toNum(raw.settled, 0) ? 1 : 0,
        created_at: toStr(raw.created_at),
        linked_expense_id: toNullableId(raw.linked_expense_id),
      };
    default:
      return { ...raw };
  }
}

function rowToValues(tableName, row) {
  const cols = TABLE_COLUMNS[tableName];
  return cols.map((col) => {
    const v = row[col];
    if (v === undefined || v === null) return "";
    if (typeof v === "boolean") return v ? 1 : 0;
    return v;
  });
}

function valuesToRows(tableName, values) {
  const expectedCols = TABLE_COLUMNS[tableName];
  if (!values || values.length <= 1) return [];
  const header = values[0].map((h) => String(h || "").trim());
  const colIndex = {};
  for (const col of expectedCols) {
    colIndex[col] = header.indexOf(col);
  }
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const rawArr = values[i];
    if (!rawArr || rawArr.every((cell) => cell === undefined || cell === null || String(cell) === "")) {
      continue;
    }
    const obj = {};
    for (const col of expectedCols) {
      const idx = colIndex[col];
      obj[col] = idx >= 0 && rawArr[idx] !== undefined ? rawArr[idx] : "";
    }
    rows.push({ rowNumber: i + 1, data: normalizeRow(tableName, obj) });
  }
  return rows;
}

function maxId(rows) {
  let max = 0;
  for (const r of rows) {
    const id = Number(r?.id || r?.data?.id || 0);
    if (Number.isFinite(id) && id > max) max = id;
  }
  return max;
}

function sortTags(rows) {
  return [...rows].sort((a, b) => {
    if (b.usage_count !== a.usage_count) return b.usage_count - a.usage_count;
    return a.name.toLowerCase().localeCompare(b.name.toLowerCase());
  });
}

function sortRituals(rows) {
  return [...rows].sort((a, b) => {
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return a.id - b.id;
  });
}

function sortBuyItems(rows) {
  return [...rows].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed - b.completed;
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return a.id - b.id;
  });
}

function sortTasks(rows) {
  return [...rows].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed - b.completed;
    if (a.due_date !== b.due_date) return a.due_date.localeCompare(b.due_date);
    if (a.due_time !== b.due_time) return a.due_time.localeCompare(b.due_time);
    return a.id - b.id;
  });
}

function sortSettlements(rows) {
  return [...rows].sort((a, b) => {
    if (a.settled !== b.settled) return a.settled - b.settled;
    if (a.direction !== b.direction) return a.direction.localeCompare(b.direction);
    const pCmp = a.person.toLowerCase().localeCompare(b.person.toLowerCase());
    if (pCmp !== 0) return pCmp;
    return a.id - b.id;
  });
}

function sortNotes(rows) {
  return [...rows].sort((a, b) => {
    const tCmp = String(b.updated_at || "").localeCompare(String(a.updated_at || ""));
    if (tCmp !== 0) return tCmp;
    return b.id - a.id;
  });
}

function sortLearningNotes(rows) {
  return [...rows].sort((a, b) => {
    const tCmp = String(b.created_at || "").localeCompare(String(a.created_at || ""));
    if (tCmp !== 0) return tCmp;
    return b.id - a.id;
  });
}

export function calculateContinuousStreaks(allActiveDates) {
  const sorted = Array.from(new Set(allActiveDates)).sort();
  const set = new Set(sorted);
  const today = todayISO();
  const yesterday = addDays(today, -1);

  let currentStreak = 0;
  let checkDate = today;
  if (set.has(today)) {
    while (set.has(checkDate)) {
      currentStreak++;
      checkDate = addDays(checkDate, -1);
    }
  } else if (set.has(yesterday)) {
    checkDate = yesterday;
    while (set.has(checkDate)) {
      currentStreak++;
      checkDate = addDays(checkDate, -1);
    }
  }

  let highestStreak = 0;
  let currentRun = 0;
  let prev = null;
  for (const d of sorted) {
    if (prev === null) {
      currentRun = 1;
    } else if (addDays(prev, 1) === d) {
      currentRun++;
    } else {
      currentRun = 1;
    }
    if (currentRun > highestStreak) highestStreak = currentRun;
    prev = d;
  }

  if (currentStreak > highestStreak) highestStreak = currentStreak;
  return { currentStreak, highestStreak, activeSet: set };
}

function buildErrorFromStatus(status, detail) {
  const snippet = String(detail || "").slice(0, 160);
  if (status === 401) {
    return new SheetsError(
      "AUTH_EXPIRED",
      "Your Google sign-in has expired. Please sign out and sign in again to continue.",
      401
    );
  }
  if (status === 403) {
    return new SheetsError(
      "PERMISSION_DENIED",
      "Google Sheets permission is missing or denied for this account. Please sign out, sign in again, and allow Google Sheets access.",
      403
    );
  }
  if (status === 404) {
    return new SheetsError(
      "NOT_FOUND",
      "Your Google Sheet could not be found. Please refresh or sign in again.",
      404
    );
  }
  if (status === 429) {
    return new SheetsError(
      "API_ERROR",
      "Google Sheets rate limit reached. Please wait a few seconds and try again.",
      429
    );
  }
  return new SheetsError(
    "API_ERROR",
    `Couldn't reach Google Sheets (HTTP ${status}). ${snippet}`.trim(),
    status
  );
}

// ───────────── DEDUPLICATION SIGNATURES FOR MIGRATION ─────────────
function expenseSignature(e, tagNameById) {
  const catName = tagNameById.get(Number(e.category_id)) || "";
  return [
    String(e.date || "").trim(),
    String(e.type || "expense").trim().toLowerCase(),
    catName.toLowerCase(),
    String(e.title || "").trim().toLowerCase(),
    Number(e.amount || 0).toFixed(2),
    String(e.note || "").trim().toLowerCase(),
  ].join("|");
}

function breakdownSignature(b) {
  return [
    Number(b.expense_id || 0),
    String(b.label || "").trim().toLowerCase(),
    Number(b.amount || 0).toFixed(2),
    Number(b.sort_order || 0),
  ].join("|");
}

function tagSignature(t) {
  return `${String(t.kind || "expense").trim().toLowerCase()}|${String(t.name || "").trim().toLowerCase()}`;
}

function ritualSignature(r) {
  return String(r.name || "").trim().toLowerCase();
}

function learningNoteSignature(n) {
  return `${String(n.date || "").trim()}|${String(n.body || "").trim()}`;
}

function noteSignature(n) {
  return `${String(n.title || "").trim()}|${String(n.body || "").trim()}`;
}

function buyItemSignature(b) {
  return [
    String(b.title || "").trim().toLowerCase(),
    Number(b.price_min || 0).toFixed(2),
    Number(b.price_max || 0).toFixed(2),
  ].join("|");
}

function taskSignature(t) {
  return [
    String(t.title || "").trim().toLowerCase(),
    String(t.due_date || "").trim(),
    String(t.due_time || "09:00").trim(),
    String(t.description || "").trim().toLowerCase(),
  ].join("|");
}

function settlementSignature(s) {
  return [
    String(s.direction || "give").trim().toLowerCase(),
    String(s.person || "").trim().toLowerCase(),
    Number(s.amount || 0).toFixed(2),
    String(s.note || "").trim().toLowerCase(),
  ].join("|");
}

export function createSheetsStore({ fetchFn = null, onRefreshToken = null, now = () => Date.now() } = {}) {
  let token = null;
  let ownerEmail = null;
  let sheetId = null;
  let isDemo = false;
  let loaded = false;
  let lastLoadedAt = null;
  let tabSheetIds = {};
  let data = emptyTables();
  let rowEntries = {}; // tableName -> Array<{ rowNumber, data }>
  let rowEntriesFresh = {}; // tableName -> boolean
  const writeChains = new Map();
  let refreshPromise = null;
  let lastGeneratedId = 0;

  function generateUniqueId(tableName) {
    const existingMax = maxId(data[tableName] || []);
    // Offset from 2023-11-14 keeps IDs <= 14 digits (exact in Sheets & JS) with 1000x/ms shard entropy.
    const msSinceEpoch = Math.max(1, Date.now() - 1700000000000);
    const sharded = msSinceEpoch * 1000 + Math.floor(Math.random() * 1000);
    const next = Math.max(sharded, existingMax + 1, lastGeneratedId + 1);
    lastGeneratedId = next;
    return next;
  }

  function setTableCache(tableName, entries, isFresh = true) {
    rowEntries[tableName] = entries;
    rowEntriesFresh[tableName] = isFresh;
    data[tableName] = entries.map((e) => e.data);
  }

  function parseUpdatedStartRow(updatedRange) {
    if (!updatedRange || typeof updatedRange !== "string") return null;
    const parts = updatedRange.split("!");
    const cellPart = parts[1] || parts[0];
    const m = cellPart.match(/[A-Z]+(\d+)/);
    return m ? Number(m[1]) : null;
  }

  function recordAppendedRows(tableName, rows, updatedRange) {
    const startRow = parseUpdatedStartRow(updatedRange);
    const currentEntries = rowEntries[tableName] || [];
    if (startRow && rowEntriesFresh[tableName]) {
      const appended = rows.map((rowData, i) => ({
        rowNumber: startRow + i,
        data: rowData,
      }));
      setTableCache(tableName, [...currentEntries, ...appended], true);
    } else {
      // Still update data immediately; rowNumbers will refresh on next update/delete.
      data[tableName] = [...(data[tableName] || []), ...rows];
      rowEntriesFresh[tableName] = false;
    }
  }

  function recordDeletedRows(tableName, deletedRowNumbers) {
    const delSet = new Set(deletedRowNumbers);
    const sortedAsc = Array.from(delSet).sort((a, b) => a - b);
    const currentEntries = rowEntries[tableName] || [];
    const nextEntries = currentEntries
      .filter((e) => !delSet.has(e.rowNumber))
      .map((e) => {
        let shift = 0;
        for (const dr of sortedAsc) {
          if (dr < e.rowNumber) shift++;
        }
        return shift > 0 ? { rowNumber: e.rowNumber - shift, data: e.data } : e;
      });
    setTableCache(tableName, nextEntries, Boolean(rowEntriesFresh[tableName]));
  }

  function getFetch() {
    if (fetchFn) return fetchFn;
    if (typeof fetch === "function") return fetch;
    throw new SheetsError("NETWORK", "Network client is unavailable on this device.");
  }

  function requireSession() {
    if (isDemo) return;
    if (!token || !ownerEmail || !sheetId) {
      throw new SheetsError("UNAUTHENTICATED", "Sign in with Google before accessing your data.");
    }
  }

  function enqueueWrite(work, queueKey = "global") {
    const prev = writeChains.get(queueKey) || Promise.resolve();
    const next = prev.then(work, work);
    writeChains.set(
      queueKey,
      next.catch(() => {})
    );
    return next;
  }

  async function apiRequest(url, options = {}, { allowRetryAuth = true, overrideToken = null, timeoutMs = 10000 } = {}) {
    const doFetch = getFetch();
    const bearer = overrideToken || token;
    if (!bearer) {
      throw new SheetsError("UNAUTHENTICATED", "Please sign in with Google to continue.");
    }

    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller && timeoutMs > 0 ? setTimeout(() => controller.abort(), timeoutMs) : null;
    const startedAt = now();
    const method = (options.method || "GET").toUpperCase();
    const shortPath = String(url).replace(/^https:\/\/[^/]+/, "").split("?")[0];

    let res;
    try {
      res = await doFetch(url, {
        ...options,
        ...(controller ? { signal: controller.signal } : {}),
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${bearer}`,
        },
      });
    } catch (err) {
      const elapsed = now() - startedAt;
      if (typeof console !== "undefined" && console.log) {
        console.log(`[Sheets] ${method} ${shortPath} ${err?.name === "AbortError" ? "TIMEOUT" : "ERR"} (${elapsed}ms)`);
      }
      if (err?.name === "AbortError") {
        throw new SheetsError(
          "NETWORK",
          "Google Sheets took too long to respond (10s timeout). Please check your internet and try again."
        );
      }
      throw new SheetsError(
        "NETWORK",
        "No internet connection. Couldn't reach Google Sheets — nothing was saved."
      );
    } finally {
      if (timer) clearTimeout(timer);
    }

    const elapsed = now() - startedAt;
    if (elapsed > 1500 && typeof console !== "undefined" && console.log) {
      console.log(`[Sheets] SLOW ${method} ${shortPath} -> ${res.status} (${elapsed}ms)`);
    }

    if (res.status === 401 && allowRetryAuth && onRefreshToken && !overrideToken && !isDemo) {
      let refreshed = null;
      try {
        refreshed = await onRefreshToken();
      } catch (_) {
        refreshed = null;
      }
      if (refreshed && refreshed !== bearer) {
        token = refreshed;
        return apiRequest(url, options, { allowRetryAuth: false });
      }
    }

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw buildErrorFromStatus(res.status, detail);
    }
    const text = await res.text().catch(() => "");
    return text ? JSON.parse(text) : {};
  }

  function configureSession({ token: nextToken, ownerEmail: nextEmail, sheetId: nextSheetId, isDemo: nextDemo = false }) {
    const normalized = normalizeEmail(nextEmail);
    const switchingAccount = ownerEmail && normalized && ownerEmail !== normalized;
    if (switchingAccount || isDemo !== nextDemo) {
      data = emptyTables();
      rowEntries = {};
      rowEntriesFresh = {};
      tabSheetIds = {};
      loaded = false;
      lastLoadedAt = null;
    }
    token = nextToken || null;
    ownerEmail = normalized || null;
    sheetId = nextSheetId || null;
    isDemo = Boolean(nextDemo);
    if (isDemo && !loaded) {
      seedDemoMemory();
    }
  }

  function clearSession() {
    token = null;
    ownerEmail = null;
    sheetId = null;
    isDemo = false;
    loaded = false;
    lastLoadedAt = null;
    tabSheetIds = {};
    data = emptyTables();
    rowEntries = {};
    rowEntriesFresh = {};
    writeChains.clear();
    refreshPromise = null;
  }

  function seedDemoMemory() {
    data = emptyTables();
    data.rituals = DEFAULT_RITUALS.map((r, i) => ({ id: i + 1, ...r }));
    data.tags = STARTER_TAGS.map(([kind, name], i) => ({ id: i + 1, kind, name, usage_count: 0 }));
    loaded = true;
    lastLoadedAt = now();
  }

  function getSessionInfo() {
    return { token, ownerEmail, sheetId, isDemo, loaded, lastLoadedAt };
  }

  async function readSpreadsheetMeta(targetToken, targetSheetId) {
    const meta = await apiRequest(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(targetSheetId)}?fields=properties.title,sheets.properties(sheetId,title)`,
      {},
      { overrideToken: targetToken }
    );
    const map = {};
    for (const sheet of meta.sheets || []) {
      const p = sheet.properties;
      if (p?.title && p.sheetId !== undefined) map[p.title] = p.sheetId;
    }
    return map;
  }

  async function ensureSheetTabs(targetToken, targetSheetId) {
    let existingMap = await readSpreadsheetMeta(targetToken, targetSheetId);
    const missing = TABLE_NAMES.filter((title) => existingMap[title] === undefined);
    if (missing.length > 0) {
      await apiRequest(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(targetSheetId)}:batchUpdate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            requests: missing.map((title) => ({ addSheet: { properties: { title } } })),
          }),
        },
        { overrideToken: targetToken }
      );
      await apiRequest(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(targetSheetId)}/values:batchUpdate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            valueInputOption: "RAW",
            data: missing.map((title) => ({
              range: `${title}!A1`,
              majorDimension: "ROWS",
              values: [TABLE_COLUMNS[title]],
            })),
          }),
        },
        { overrideToken: targetToken }
      );
      existingMap = await readSpreadsheetMeta(targetToken, targetSheetId);
    }
    tabSheetIds = existingMap;
    return existingMap;
  }

  async function ensureHeaders(targetToken, targetSheetId, tableNames = TABLE_NAMES) {
    const query = tableNames.map((t) => `ranges=${encodeURIComponent(`${t}!A1:Z1`)}`).join("&");
    const res = await apiRequest(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(targetSheetId)}/values:batchGet?${query}&valueRenderOption=FORMATTED_VALUE`,
      {},
      { overrideToken: targetToken }
    );
    const updates = [];
    const valueRanges = res.valueRanges || [];
    tableNames.forEach((table, idx) => {
      const existingHeader = valueRanges[idx]?.values?.[0] || [];
      const expected = TABLE_COLUMNS[table];
      const matches = expected.every((col, cIdx) => String(existingHeader[cIdx] || "").trim() === col);
      if (existingHeader.length === 0) {
        updates.push({
          range: `${table}!A1`,
          majorDimension: "ROWS",
          values: [expected],
        });
      } else if (!matches) {
        // Only append missing columns at the end so existing column positions aren't shifted.
        const missingCols = expected.filter((col) => !existingHeader.map((h) => String(h || "").trim()).includes(col));
        if (missingCols.length > 0) {
          updates.push({
            range: `${table}!A1`,
            majorDimension: "ROWS",
            values: [[...existingHeader, ...missingCols]],
          });
        }
      }
    });
    if (updates.length > 0) {
      await apiRequest(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(targetSheetId)}/values:batchUpdate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ valueInputOption: "RAW", data: updates }),
        },
        { overrideToken: targetToken }
      );
    }
  }

  async function verifySheetOwnership(targetToken, targetSheetId, expectedEmail) {
    const norm = normalizeEmail(expectedEmail);
    if (!norm) {
      throw new SheetsError("UNAUTHENTICATED", "Could not verify your Google account email.");
    }
    try {
      const fileMeta = await apiRequest(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(targetSheetId)}?fields=id,name,mimeType,trashed,ownedByMe,appProperties`,
        {},
        { overrideToken: targetToken }
      );
      if (fileMeta.trashed) return { valid: false, reason: "trashed" };
      if (fileMeta.mimeType && fileMeta.mimeType !== "application/vnd.google-apps.spreadsheet") {
        return { valid: false, reason: "wrong_type" };
      }
      if (fileMeta.ownedByMe === false) {
        return { valid: false, reason: "not_owner" };
      }
      const taggedOwner = normalizeEmail(fileMeta.appProperties?.winnieOwnerEmail);
      if (taggedOwner && taggedOwner !== norm) {
        return { valid: false, reason: "owner_mismatch" };
      }
    } catch (err) {
      if (err.code === "NOT_FOUND") return { valid: false, reason: "not_found" };
      throw err;
    }

    // Also double-check the profile tab inside the sheet itself.
    try {
      const profileRes = await apiRequest(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(targetSheetId)}/values/profile!A1:D5?valueRenderOption=FORMATTED_VALUE`,
        {},
        { overrideToken: targetToken }
      );
      const profileRows = valuesToRows("profile", profileRes.values || []);
      const existingEmail = normalizeEmail(profileRows[0]?.data?.email);
      if (existingEmail && existingEmail !== norm) {
        return { valid: false, reason: "profile_mismatch" };
      }
    } catch (err) {
      // Missing profile tab is fine; ensureSheetTabs creates it later.
      if (err.code === "AUTH_EXPIRED" || err.code === "PERMISSION_DENIED" || err.code === "NETWORK") {
        throw err;
      }
    }
    return { valid: true };
  }

  async function tagSpreadsheetOwner(targetToken, targetSheetId, expectedEmail) {
    const norm = normalizeEmail(expectedEmail);
    try {
      await apiRequest(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(targetSheetId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            appProperties: {
              winnieApp: "true",
              winnieOwnerEmail: norm,
            },
          }),
        },
        { overrideToken: targetToken }
      );
    } catch (err) {
      // Non-fatal if metadata patch fails; ownership is still checked via ownedByMe + profile tab.
      if (err.code === "AUTH_EXPIRED") throw err;
    }
  }

  async function findOrCreateSpreadsheet({ token: targetToken, email, cachedSheetId = null, skipSetupIfValid = false }) {
    const normEmail = normalizeEmail(email);
    if (!targetToken || !normEmail) {
      throw new SheetsError("UNAUTHENTICATED", "Sign in with a verified Google account to access your data.");
    }

    // 1. Validate cached spreadsheet ID for this exact email first.
    if (cachedSheetId) {
      if (skipSetupIfValid) {
        const [check, metaMap] = await Promise.all([
          verifySheetOwnership(targetToken, cachedSheetId, normEmail),
          readSpreadsheetMeta(targetToken, cachedSheetId).catch(() => null),
        ]);
        if (check.valid && metaMap && TABLE_NAMES.every((t) => metaMap[t] !== undefined)) {
          tabSheetIds = metaMap;
          return cachedSheetId;
        }
        if (check.valid) {
          await ensureSheetTabs(targetToken, cachedSheetId);
          await ensureHeaders(targetToken, cachedSheetId);
          await tagSpreadsheetOwner(targetToken, cachedSheetId, normEmail);
          return cachedSheetId;
        }
        if (check.reason === "owner_mismatch" || check.reason === "profile_mismatch" || check.reason === "not_owner") {
          cachedSheetId = null;
        }
      } else {
        const check = await verifySheetOwnership(targetToken, cachedSheetId, normEmail);
        if (check.valid) {
          await ensureSheetTabs(targetToken, cachedSheetId);
          await ensureHeaders(targetToken, cachedSheetId);
          await tagSpreadsheetOwner(targetToken, cachedSheetId, normEmail);
          return cachedSheetId;
        }
        if (check.reason === "owner_mismatch" || check.reason === "profile_mismatch" || check.reason === "not_owner") {
          // Never use another account's cached sheet ID; ignore it and find/create this user's own sheet.
          cachedSheetId = null;
        }
      }
    }

    // 2. Deterministic Drive search owned by this authenticated Gmail account.
    const q = encodeURIComponent(
      `mimeType='application/vnd.google-apps.spreadsheet' and name='${SHEETS_SPREADSHEET_NAME}' and trashed=false and 'me' in owners`
    );
    const searchData = await apiRequest(
      `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=createdTime%20asc&fields=files(id,name,createdTime,ownedByMe,appProperties)`,
      {},
      { overrideToken: targetToken }
    );
    const files = Array.isArray(searchData.files) ? searchData.files : [];

    // Prefer exact appProperties match, otherwise oldest valid spreadsheet owned by this user.
    const exactMatch = files.find(
      (f) => normalizeEmail(f.appProperties?.winnieOwnerEmail) === normEmail
    );
    const candidates = exactMatch
      ? [exactMatch, ...files.filter((f) => f.id !== exactMatch.id)]
      : files;

    for (const file of candidates) {
      const check = await verifySheetOwnership(targetToken, file.id, normEmail);
      if (check.valid) {
        await ensureSheetTabs(targetToken, file.id);
        await ensureHeaders(targetToken, file.id);
        await tagSpreadsheetOwner(targetToken, file.id, normEmail);
        return file.id;
      }
    }

    // 3. Create a brand new spreadsheet owned by this Gmail account.
    const created = await apiRequest(
      "https://sheets.googleapis.com/v4/spreadsheets",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          properties: { title: SHEETS_SPREADSHEET_NAME },
          sheets: TABLE_NAMES.map((title) => ({ properties: { title } })),
        }),
      },
      { overrideToken: targetToken }
    );

    const newSheetId = created.spreadsheetId;
    if (!newSheetId) {
      throw new SheetsError("API_ERROR", "Google Sheets did not return a spreadsheet ID.");
    }

    const newMap = {};
    for (const s of created.sheets || []) {
      if (s.properties?.title && s.properties.sheetId !== undefined) {
        newMap[s.properties.title] = s.properties.sheetId;
      }
    }
    tabSheetIds = newMap;

    const headerUpdates = TABLE_NAMES.map((title) => ({
      range: `${title}!A1`,
      majorDimension: "ROWS",
      values:
        title === "profile"
          ? [TABLE_COLUMNS.profile, [normEmail, "", "", nowISO()]]
          : [TABLE_COLUMNS[title]],
    }));

    await apiRequest(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(newSheetId)}/values:batchUpdate`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ valueInputOption: "RAW", data: headerUpdates }),
      },
      { overrideToken: targetToken }
    );

    await tagSpreadsheetOwner(targetToken, newSheetId, normEmail);
    return newSheetId;
  }

  async function fetchRawTables(tableNames) {
    requireSession();
    const query = tableNames
      .map((t) => {
        const lastCol = columnLetter(TABLE_COLUMNS[t].length);
        return `ranges=${encodeURIComponent(`${t}!A1:${lastCol}`)}`;
      })
      .join("&");
    const res = await apiRequest(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values:batchGet?${query}&valueRenderOption=FORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING`
    );
    const out = {};
    const ranges = res.valueRanges || [];
    tableNames.forEach((name, i) => {
      out[name] = valuesToRows(name, ranges[i]?.values || []);
    });
    return out;
  }

  async function resolveRowById(tableName, targetId) {
    const idNum = Number(targetId);
    if (rowEntriesFresh[tableName] && Array.isArray(rowEntries[tableName])) {
      const cached = rowEntries[tableName].find((e) => Number(e.data.id) === idNum);
      if (cached) {
        // Lightweight 1-cell check ensures no row shift occurred from another device.
        try {
          const check = await apiRequest(
            `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(`${tableName}!A${cached.rowNumber}:A${cached.rowNumber}`)}?valueRenderOption=FORMATTED_VALUE`
          );
          const cellVal = check?.values?.[0]?.[0];
          if (Number(cellVal) === idNum) {
            return cached;
          }
        } catch (err) {
          if (err.code === "AUTH_EXPIRED" || err.code === "PERMISSION_DENIED" || err.code === "NETWORK") {
            throw err;
          }
        }
      }
    }
    const raw = await fetchRawTables([tableName]);
    setTableCache(tableName, raw[tableName], true);
    return raw[tableName].find((e) => Number(e.data.id) === idNum) || null;
  }

  async function resolveRowByDate(tableName, dateStr) {
    if (rowEntriesFresh[tableName] && Array.isArray(rowEntries[tableName])) {
      const cached = rowEntries[tableName].find((e) => e.data.date === dateStr);
      if (cached) {
        try {
          const check = await apiRequest(
            `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(`${tableName}!A${cached.rowNumber}:A${cached.rowNumber}`)}?valueRenderOption=FORMATTED_VALUE`
          );
          const cellVal = String(check?.values?.[0]?.[0] || "");
          if (cellVal === dateStr) return cached;
        } catch (err) {
          if (err.code === "AUTH_EXPIRED" || err.code === "PERMISSION_DENIED" || err.code === "NETWORK") {
            throw err;
          }
        }
      }
    }
    const raw = await fetchRawTables([tableName]);
    setTableCache(tableName, raw[tableName], true);
    return raw[tableName].find((e) => e.data.date === dateStr) || null;
  }

  function assertProfileOwnerMatch(profileEntries) {
    if (!ownerEmail) return;
    const sheetEmail = normalizeEmail(profileEntries?.[0]?.data?.email);
    if (sheetEmail && sheetEmail !== ownerEmail) {
      throw new SheetsError(
        "ACCOUNT_MISMATCH",
        "This Google Sheet belongs to a different Gmail account. Access blocked for your protection."
      );
    }
  }

  function applyRawTable(tableName, entries) {
    setTableCache(tableName, entries, true);
  }

  async function refreshTables(tableNames) {
    if (isDemo) return data;
    const rawMap = await fetchRawTables(tableNames);
    if (rawMap.profile) assertProfileOwnerMatch(rawMap.profile);
    for (const name of tableNames) {
      applyRawTable(name, rawMap[name]);
    }
    return rawMap;
  }

  async function refreshAll({ force = false } = {}) {
    if (isDemo) {
      if (!loaded) seedDemoMemory();
      return { gender: data.profile[0]?.gender || null, tables: data };
    }
    requireSession();
    if (!force && refreshPromise) return refreshPromise;
    refreshPromise = (async () => {
      const rawMap = await fetchRawTables(TABLE_NAMES);
      assertProfileOwnerMatch(rawMap.profile);
      for (const name of TABLE_NAMES) {
        applyRawTable(name, rawMap[name]);
      }
      loaded = true;
      lastLoadedAt = now();
      return {
        gender: data.profile[0]?.gender || null,
        tables: data,
        lastLoadedAt,
      };
    })();
    try {
      return await refreshPromise;
    } finally {
      refreshPromise = null;
    }
  }

  async function ensureTabId(tableName) {
    if (tabSheetIds[tableName] !== undefined) return tabSheetIds[tableName];
    tabSheetIds = await readSpreadsheetMeta(token, sheetId);
    if (tabSheetIds[tableName] === undefined) {
      await ensureSheetTabs(token, sheetId);
    }
    return tabSheetIds[tableName];
  }

  async function appendRows(tableName, rows) {
    if (!rows.length) return null;
    const values = rows.map((r) => rowToValues(tableName, r));
    const res = await apiRequest(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(`${tableName}!A1`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          majorDimension: "ROWS",
          values,
        }),
      }
    );
    return res?.updates?.updatedRange || null;
  }

  async function updateRowAt(tableName, rowNumber, rowObj) {
    const lastCol = columnLetter(TABLE_COLUMNS[tableName].length);
    const range = `${tableName}!A${rowNumber}:${lastCol}${rowNumber}`;
    await apiRequest(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(range)}?valueInputOption=RAW`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          range,
          majorDimension: "ROWS",
          values: [rowToValues(tableName, rowObj)],
        }),
      }
    );
  }

  async function batchUpdateRanges(rangeUpdates) {
    if (!rangeUpdates.length) return;
    await apiRequest(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values:batchUpdate`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          valueInputOption: "RAW",
          data: rangeUpdates,
        }),
      }
    );
  }

  async function deleteRowsAt(tableName, rowNumbers) {
    if (!rowNumbers.length) return;
    const gid = await ensureTabId(tableName);
    const uniqueSortedDesc = Array.from(new Set(rowNumbers)).sort((a, b) => b - a);
    const requests = uniqueSortedDesc.map((rowNum) => ({
      deleteDimension: {
        range: {
          sheetId: gid,
          dimension: "ROWS",
          startIndex: rowNum - 1,
          endIndex: rowNum,
        },
      },
    }));
    await apiRequest(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}:batchUpdate`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requests }),
      }
    );
  }

  async function replaceTableSafely(tableName, existingEntries, nextRows) {
    // Write complete new content first starting at A1 (never clear the whole sheet beforehand!).
    const lastCol = columnLetter(TABLE_COLUMNS[tableName].length);
    const values = [TABLE_COLUMNS[tableName], ...nextRows.map((r) => rowToValues(tableName, r))];
    const writeRange = `${tableName}!A1:${lastCol}${values.length}`;
    await apiRequest(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(writeRange)}?valueInputOption=RAW`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          range: writeRange,
          majorDimension: "ROWS",
          values,
        }),
      }
    );

    const oldMaxRow = existingEntries.reduce((m, e) => Math.max(m, e.rowNumber), 1);
    const newMaxRow = values.length;
    if (oldMaxRow > newMaxRow) {
      const gid = await ensureTabId(tableName);
      await apiRequest(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}:batchUpdate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            requests: [
              {
                deleteDimension: {
                  range: {
                    sheetId: gid,
                    dimension: "ROWS",
                    startIndex: newMaxRow,
                    endIndex: oldMaxRow,
                  },
                },
              },
            ],
          }),
        }
      );
    }
  }

  // ───────────── PROFILE ─────────────
  function getProfile() {
    return data.profile[0] || null;
  }

  async function saveProfile({ email, name, gender }) {
    const normEmail = normalizeEmail(email || ownerEmail);
    if (isDemo) {
      data.profile = [{ email: normEmail, name: name || "", gender: gender || "", updated_at: nowISO() }];
      return data.profile[0];
    }
    return enqueueWrite(async () => {
      requireSession();
      if (normEmail !== ownerEmail) {
        throw new SheetsError("ACCOUNT_MISMATCH", "Cannot update profile for a different Gmail account.");
      }
      const raw = await fetchRawTables(["profile"]);
      assertProfileOwnerMatch(raw.profile);
      const nextProfile = {
        email: normEmail,
        name: toStr(name !== undefined ? name : raw.profile[0]?.data?.name),
        gender: toStr(gender !== undefined ? gender : raw.profile[0]?.data?.gender),
        updated_at: nowISO(),
      };
      if (raw.profile.length > 0) {
        await updateRowAt("profile", raw.profile[0].rowNumber, nextProfile);
      } else {
        await appendRows("profile", [nextProfile]);
      }
      data.profile = [nextProfile];
      return nextProfile;
    });
  }

  // ───────────── SEED DEFAULTS (DIRECTLY ON GOOGLE SHEETS) ─────────────
  async function seedDefaultsIfEmpty({ useCache = false } = {}) {
    if (isDemo) {
      if (!data.rituals.length) data.rituals = DEFAULT_RITUALS.map((r, i) => ({ id: i + 1, ...r }));
      if (!data.tags.length) data.tags = STARTER_TAGS.map(([kind, name], i) => ({ id: i + 1, kind, name, usage_count: 0 }));
      return;
    }
    if (useCache && loaded && data.rituals.length > 0 && data.tags.length > 0) {
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const raw = await fetchRawTables(["rituals", "tags"]);
      if (raw.rituals.length === 0) {
        const defaultRows = DEFAULT_RITUALS.map((r, i) => ({ id: i + 1, ...r }));
        const rRange = await appendRows("rituals", defaultRows);
        recordAppendedRows("rituals", defaultRows, rRange);
      } else {
        applyRawTable("rituals", raw.rituals);
      }

      if (raw.tags.length === 0) {
        const starterRows = STARTER_TAGS.map(([kind, name], i) => ({
          id: i + 1,
          kind,
          name,
          usage_count: 0,
        }));
        const tRange = await appendRows("tags", starterRows);
        recordAppendedRows("tags", starterRows, tRange);
      } else {
        applyRawTable("tags", raw.tags);
      }
    });
  }

  // ───────────── SAFE ONE-TIME NON-DESTRUCTIVE MIGRATION ─────────────
  async function migrateLocalData(localTables) {
    if (isDemo) return { migratedCounts: {}, totalMigrated: 0, verified: true };
    return enqueueWrite(async () => {
      requireSession();
      if (!localTables) return { migratedCounts: {}, totalMigrated: 0, verified: true };

      const remoteRaw = await fetchRawTables(TABLE_NAMES);
      assertProfileOwnerMatch(remoteRaw.profile);
      const remote = {};
      for (const name of TABLE_NAMES) {
        remote[name] = remoteRaw[name].map((e) => e.data);
      }

      const toAppend = {};
      const migratedCounts = {};

      // 1. Tags (with ID remap so migrated expenses keep valid category_id)
      const tagIdMap = new Map();
      const tagSigs = new Set(remote.tags.map(tagSignature));
      const tagNameByIdRemote = new Map(remote.tags.map((t) => [t.id, t.name]));
      let nextTagId = maxId(remote.tags) + 1;
      const newTags = [];
      for (const localTag of (localTables.tags || []).map((r) => normalizeRow("tags", r))) {
        if (!localTag?.name?.trim()) continue;
        const sig = tagSignature(localTag);
        const existingRemote = remote.tags.find((rt) => tagSignature(rt) === sig) || newTags.find((nt) => tagSignature(nt) === sig);
        if (existingRemote) {
          tagIdMap.set(localTag.id, existingRemote.id);
          continue;
        }
        const row = { ...localTag, id: nextTagId++ };
        tagIdMap.set(localTag.id, row.id);
        tagNameByIdRemote.set(row.id, row.name);
        tagSigs.add(sig);
        newTags.push(row);
      }
      if (newTags.length) toAppend.tags = newTags;

      const localTagNameById = new Map(
        (localTables.tags || []).map((t) => [toNum(t.id), toStr(t.name)])
      );

      // 2. Rituals (with ID remap so migrated ritual_logs keep valid ritual_id)
      const ritualIdMap = new Map();
      let nextRitualId = maxId(remote.rituals) + 1;
      const newRituals = [];
      for (const localRitual of (localTables.rituals || []).map((r) => normalizeRow("rituals", r))) {
        if (!localRitual?.name?.trim()) continue;
        const sig = ritualSignature(localRitual);
        const existingRemote =
          remote.rituals.find((rr) => ritualSignature(rr) === sig) ||
          newRituals.find((nr) => ritualSignature(nr) === sig);
        if (existingRemote) {
          ritualIdMap.set(localRitual.id, existingRemote.id);
          continue;
        }
        const row = { ...localRitual, id: nextRitualId++ };
        ritualIdMap.set(localRitual.id, row.id);
        newRituals.push(row);
      }
      if (newRituals.length) toAppend.rituals = newRituals;

      // 3. Expenses + breakdown items
      const expenseIdMap = new Map();
      const existingExpenseSigs = new Set(remote.expenses.map((e) => expenseSignature(e, tagNameByIdRemote)));
      let nextExpenseId = maxId(remote.expenses) + 1;
      const newExpenses = [];
      for (const localExp of (localTables.expenses || []).map((r) => normalizeRow("expenses", r))) {
        if (!localExp?.date || !localExp?.title?.trim()) continue;
        const mappedCategoryId = localExp.category_id ? tagIdMap.get(localExp.category_id) || null : null;
        const sig = expenseSignature(
          { ...localExp, category_id: mappedCategoryId },
          tagNameByIdRemote
        );
        const localSig = expenseSignature(localExp, localTagNameById);
        if (existingExpenseSigs.has(sig) || existingExpenseSigs.has(localSig)) {
          // Match existing remote expense ID so breakdown items can still be checked safely
          const match = remote.expenses.find((re) => {
            const rSig = expenseSignature(re, tagNameByIdRemote);
            return rSig === sig || rSig === localSig;
          });
          if (match) expenseIdMap.set(localExp.id, match.id);
          continue;
        }
        const row = { ...localExp, id: nextExpenseId++, category_id: mappedCategoryId };
        expenseIdMap.set(localExp.id, row.id);
        existingExpenseSigs.add(sig);
        newExpenses.push(row);
      }
      if (newExpenses.length) toAppend.expenses = newExpenses;

      const existingBreakdownSigs = new Set(remote.expense_breakdown_items.map(breakdownSignature));
      let nextBreakdownId = maxId(remote.expense_breakdown_items) + 1;
      const newBreakdowns = [];
      for (const localItem of (localTables.expense_breakdown_items || []).map((r) =>
        normalizeRow("expense_breakdown_items", r)
      )) {
        const mappedExpenseId = expenseIdMap.get(localItem.expense_id);
        if (!mappedExpenseId || !localItem.label?.trim()) continue;
        const candidate = { ...localItem, id: nextBreakdownId, expense_id: mappedExpenseId };
        const sig = breakdownSignature(candidate);
        if (existingBreakdownSigs.has(sig)) continue;
        nextBreakdownId++;
        existingBreakdownSigs.add(sig);
        newBreakdowns.push(candidate);
      }
      if (newBreakdowns.length) toAppend.expense_breakdown_items = newBreakdowns;

      // 4. Ritual logs
      const existingLogKeys = new Set(remote.ritual_logs.map((l) => `${l.date}|${l.ritual_id}`));
      const newLogs = [];
      for (const localLog of (localTables.ritual_logs || []).map((r) => normalizeRow("ritual_logs", r))) {
        const mappedRitualId = ritualIdMap.get(localLog.ritual_id);
        if (!mappedRitualId || !localLog.date || !localLog.completed) continue;
        const key = `${localLog.date}|${mappedRitualId}`;
        if (existingLogKeys.has(key)) continue;
        existingLogKeys.add(key);
        newLogs.push({ date: localLog.date, ritual_id: mappedRitualId, completed: 1 });
      }
      if (newLogs.length) toAppend.ritual_logs = newLogs;

      // 5. Daily checkins
      const existingCheckinDates = new Set(remote.daily_checkins.map((c) => c.date));
      const newCheckins = [];
      for (const localCheckin of (localTables.daily_checkins || []).map((r) => normalizeRow("daily_checkins", r))) {
        if (!localCheckin?.date || existingCheckinDates.has(localCheckin.date)) continue;
        existingCheckinDates.add(localCheckin.date);
        newCheckins.push(localCheckin);
      }
      if (newCheckins.length) toAppend.daily_checkins = newCheckins;

      // 6. Period days
      const existingPeriodDates = new Set(remote.period_days.map((p) => p.date));
      const newPeriods = [];
      for (const localPeriod of (localTables.period_days || []).map((r) => normalizeRow("period_days", r))) {
        if (!localPeriod?.date || existingPeriodDates.has(localPeriod.date)) continue;
        existingPeriodDates.add(localPeriod.date);
        newPeriods.push({ date: localPeriod.date });
      }
      if (newPeriods.length) toAppend.period_days = newPeriods;

      // 7. Learning notes
      const existingLearningSigs = new Set(remote.learning_notes.map(learningNoteSignature));
      let nextLearningId = maxId(remote.learning_notes) + 1;
      const newLearning = [];
      for (const ln of (localTables.learning_notes || []).map((r) => normalizeRow("learning_notes", r))) {
        if (!ln?.date || !ln?.body?.trim()) continue;
        const sig = learningNoteSignature(ln);
        if (existingLearningSigs.has(sig)) continue;
        existingLearningSigs.add(sig);
        newLearning.push({ ...ln, id: nextLearningId++, created_at: ln.created_at || sqlNow(), updated_at: ln.updated_at || sqlNow() });
      }
      if (newLearning.length) toAppend.learning_notes = newLearning;

      // 8. Notes
      const existingNoteSigs = new Set(remote.notes.map(noteSignature));
      let nextNoteId = maxId(remote.notes) + 1;
      const newNotes = [];
      for (const n of (localTables.notes || []).map((r) => normalizeRow("notes", r))) {
        if (!n?.title?.trim() && !n?.body?.trim()) continue;
        const sig = noteSignature(n);
        if (existingNoteSigs.has(sig)) continue;
        existingNoteSigs.add(sig);
        newNotes.push({ ...n, id: nextNoteId++, created_at: n.created_at || sqlNow(), updated_at: n.updated_at || sqlNow() });
      }
      if (newNotes.length) toAppend.notes = newNotes;

      // 9. Buy items
      const existingBuySigs = new Set(remote.buy_items.map(buyItemSignature));
      let nextBuyId = maxId(remote.buy_items) + 1;
      const newBuyItems = [];
      for (const b of (localTables.buy_items || []).map((r) => normalizeRow("buy_items", r))) {
        if (!b?.title?.trim()) continue;
        const sig = buyItemSignature(b);
        if (existingBuySigs.has(sig)) continue;
        existingBuySigs.add(sig);
        newBuyItems.push({ ...b, id: nextBuyId++, created_at: b.created_at || sqlNow() });
      }
      if (newBuyItems.length) toAppend.buy_items = newBuyItems;

      // 10. Tasks
      const existingTaskSigs = new Set(remote.tasks.map(taskSignature));
      let nextTaskId = maxId(remote.tasks) + 1;
      const newTasks = [];
      for (const t of (localTables.tasks || []).map((r) => normalizeRow("tasks", r))) {
        if (!t?.title?.trim()) continue;
        const sig = taskSignature(t);
        if (existingTaskSigs.has(sig)) continue;
        existingTaskSigs.add(sig);
        newTasks.push({ ...t, id: nextTaskId++, created_at: t.created_at || sqlNow() });
      }
      if (newTasks.length) toAppend.tasks = newTasks;

      // 11. Settlements
      const existingSettlementSigs = new Set(remote.settlements.map(settlementSignature));
      let nextSettlementId = maxId(remote.settlements) + 1;
      const newSettlements = [];
      for (const st of (localTables.settlements || []).map((r) => normalizeRow("settlements", r))) {
        if (!st?.person?.trim()) continue;
        const sig = settlementSignature(st);
        if (existingSettlementSigs.has(sig)) continue;
        existingSettlementSigs.add(sig);
        newSettlements.push({ ...st, id: nextSettlementId++, created_at: st.created_at || sqlNow() });
      }
      if (newSettlements.length) toAppend.settlements = newSettlements;

      const tablesToUpload = Object.keys(toAppend);
      let totalMigrated = 0;
      for (const table of tablesToUpload) {
        const rows = toAppend[table];
        await appendRows(table, rows);
        migratedCounts[table] = rows.length;
        totalMigrated += rows.length;
      }

      if (totalMigrated === 0) {
        for (const name of TABLE_NAMES) data[name] = remote[name];
        loaded = true;
        lastLoadedAt = now();
        return { migratedCounts, totalMigrated: 0, verified: true };
      }

      // Verify by re-fetching from Google Sheets BEFORE declaring migration complete!
      const verifiedRaw = await fetchRawTables(TABLE_NAMES);
      assertProfileOwnerMatch(verifiedRaw.profile);
      for (const table of tablesToUpload) {
        const remoteIds = new Set(
          verifiedRaw[table].map((e) => (e.data.id !== undefined ? e.data.id : `${e.data.date}|${e.data.ritual_id ?? ""}`))
        );
        for (const row of toAppend[table]) {
          const expectedKey = row.id !== undefined ? row.id : `${row.date}|${row.ritual_id ?? ""}`;
          if (!remoteIds.has(expectedKey)) {
            throw new SheetsError(
              "API_ERROR",
              `Migration verification failed for ${table}. Your local data has NOT been deleted.`
            );
          }
        }
      }

      for (const name of TABLE_NAMES) {
        applyRawTable(name, verifiedRaw[name]);
      }
      loaded = true;
      lastLoadedAt = now();
      return { migratedCounts, totalMigrated, verified: true };
    });
  }

  // ───────────── RITUAL QUERIES & MUTATIONS ─────────────
  async function listRituals() {
    return sortRituals(data.rituals);
  }

  async function addRitual(name, emoji) {
    const cleanName = name.trim();
    const cleanEmoji = emoji.trim() || "✨";
    if (isDemo) {
      const id = maxId(data.rituals) + 1;
      const sort_order = data.rituals.reduce((m, r) => Math.max(m, r.sort_order), 0) + 1;
      data.rituals = [...data.rituals, { id, name: cleanName, emoji: cleanEmoji, sort_order }];
      return id;
    }
    return enqueueWrite(async () => {
      requireSession();
      const id = generateUniqueId("rituals");
      const sort_order = data.rituals.reduce((m, r) => Math.max(m, r.sort_order), 0) + 1;
      const row = { id, name: cleanName, emoji: cleanEmoji, sort_order };
      const range = await appendRows("rituals", [row]);
      recordAppendedRows("rituals", [row], range);
      return id;
    }, "rituals");
  }

  async function updateRitual(id, name, emoji) {
    const cleanName = name.trim();
    const cleanEmoji = emoji.trim() || "✨";
    if (isDemo) {
      data.rituals = data.rituals.map((r) => (r.id === Number(id) ? { ...r, name: cleanName, emoji: cleanEmoji } : r));
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const target = await resolveRowById("rituals", id);
      if (!target) {
        throw new SheetsError("NOT_FOUND", "This ritual no longer exists in Google Sheets. Please refresh.");
      }
      const next = { ...target.data, name: cleanName, emoji: cleanEmoji };
      await updateRowAt("rituals", target.rowNumber, next);
      setTableCache(
        "rituals",
        (rowEntries.rituals || []).map((e) => (e.data.id === Number(id) ? { rowNumber: e.rowNumber, data: next } : e)),
        Boolean(rowEntriesFresh.rituals)
      );
    }, "rituals");
  }

  async function deleteRitual(id) {
    const targetId = Number(id);
    if (isDemo) {
      data.ritual_logs = data.ritual_logs.filter((l) => l.ritual_id !== targetId);
      data.rituals = data.rituals.filter((r) => r.id !== targetId);
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const target = await resolveRowById("rituals", targetId);
      const hasLogs = (data.ritual_logs || []).some((l) => l.ritual_id === targetId);
      if (target) {
        await deleteRowsAt("rituals", [target.rowNumber]);
        recordDeletedRows("rituals", [target.rowNumber]);
      }
      if (hasLogs) {
        const rawLogs = rowEntriesFresh.ritual_logs
          ? rowEntries.ritual_logs
          : (await fetchRawTables(["ritual_logs"])).ritual_logs;
        const logRowsToDelete = rawLogs.filter((e) => e.data.ritual_id === targetId).map((e) => e.rowNumber);
        if (logRowsToDelete.length) {
          await deleteRowsAt("ritual_logs", logRowsToDelete);
          setTableCache(
            "ritual_logs",
            rawLogs.filter((e) => e.data.ritual_id !== targetId),
            false
          );
        }
      }
    }, "rituals");
  }

  async function reorderRituals(ordered) {
    if (isDemo) {
      const orderMap = new Map(ordered.map((r, i) => [Number(r.id), i + 1]));
      data.rituals = data.rituals.map((r) =>
        orderMap.has(r.id) ? { ...r, sort_order: orderMap.get(r.id) } : r
      );
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const entries = rowEntriesFresh.rituals
        ? rowEntries.rituals
        : (await fetchRawTables(["rituals"])).rituals;
      const orderMap = new Map(ordered.map((r, i) => [Number(r.id), i + 1]));
      const updates = [];
      const nextEntries = entries.map((e) => {
        if (orderMap.has(e.data.id)) {
          const updated = { ...e.data, sort_order: orderMap.get(e.data.id) };
          const lastCol = columnLetter(TABLE_COLUMNS.rituals.length);
          updates.push({
            range: `rituals!A${e.rowNumber}:${lastCol}${e.rowNumber}`,
            majorDimension: "ROWS",
            values: [rowToValues("rituals", updated)],
          });
          return { rowNumber: e.rowNumber, data: updated };
        }
        return e;
      });
      await batchUpdateRanges(updates);
      setTableCache("rituals", nextEntries, Boolean(rowEntriesFresh.rituals));
    }, "rituals");
  }

  async function toggleRitualLog(date, ritualId) {
    const rid = Number(ritualId);
    if (isDemo) {
      const existing = data.ritual_logs.find((l) => l.date === date && l.ritual_id === rid);
      let isCompleted = false;
      if (existing && existing.completed) {
        data.ritual_logs = data.ritual_logs.filter((l) => !(l.date === date && l.ritual_id === rid));
        isCompleted = false;
      } else if (existing) {
        data.ritual_logs = data.ritual_logs.map((l) =>
          l.date === date && l.ritual_id === rid ? { ...l, completed: 1 } : l
        );
        isCompleted = true;
      } else {
        data.ritual_logs = [...data.ritual_logs, { date, ritual_id: rid, completed: 1 }];
        isCompleted = true;
      }
      const ritual = data.rituals.find((r) => r.id === rid);
      if (ritual && ritual.name.toLowerCase().includes("study")) {
        const cRow = data.daily_checkins.find((c) => c.date === date);
        if (cRow) {
          data.daily_checkins = data.daily_checkins.map((c) =>
            c.date === date ? { ...c, studied: isCompleted ? 1 : 0 } : c
          );
        } else {
          data.daily_checkins = [...data.daily_checkins, { date, studied: isCompleted ? 1 : 0, ate_healthy: 0 }];
        }
      }
      return isCompleted;
    }

    return enqueueWrite(async () => {
      requireSession();
      if (!rowEntriesFresh.ritual_logs) {
        const raw = await fetchRawTables(["ritual_logs"]);
        applyRawTable("ritual_logs", raw.ritual_logs);
      }
      const existing = (rowEntries.ritual_logs || []).find(
        (e) => e.data.date === date && e.data.ritual_id === rid
      );
      let isCompleted = false;

      if (existing) {
        if (existing.data.completed) {
          await deleteRowsAt("ritual_logs", [existing.rowNumber]);
          recordDeletedRows("ritual_logs", [existing.rowNumber]);
          isCompleted = false;
        } else {
          const updated = { ...existing.data, completed: 1 };
          await updateRowAt("ritual_logs", existing.rowNumber, updated);
          setTableCache(
            "ritual_logs",
            (rowEntries.ritual_logs || []).map((e) =>
              e.rowNumber === existing.rowNumber ? { rowNumber: e.rowNumber, data: updated } : e
            ),
            true
          );
          isCompleted = true;
        }
      } else {
        const inserted = { date, ritual_id: rid, completed: 1 };
        const range = await appendRows("ritual_logs", [inserted]);
        recordAppendedRows("ritual_logs", [inserted], range);
        isCompleted = true;
      }

      const ritual = data.rituals.find((r) => r.id === rid);
      if (ritual && ritual.name.toLowerCase().includes("study")) {
        // Keep daily_checkins synced in the background so tapping Study feels instant.
        enqueueWrite(async () => {
          const cEntry = await resolveRowByDate("daily_checkins", date);
          if (cEntry) {
            const updatedCheckin = { ...cEntry.data, studied: isCompleted ? 1 : 0 };
            await updateRowAt("daily_checkins", cEntry.rowNumber, updatedCheckin);
            setTableCache(
              "daily_checkins",
              (rowEntries.daily_checkins || []).map((e) =>
                e.rowNumber === cEntry.rowNumber ? { rowNumber: e.rowNumber, data: updatedCheckin } : e
              ),
              Boolean(rowEntriesFresh.daily_checkins)
            );
          } else {
            const insertedCheckin = { date, studied: isCompleted ? 1 : 0, ate_healthy: 0 };
            const cRange = await appendRows("daily_checkins", [insertedCheckin]);
            recordAppendedRows("daily_checkins", [insertedCheckin], cRange);
          }
        }, "daily_checkins").catch(() => {});
        const localIdx = data.daily_checkins.findIndex((c) => c.date === date);
        if (localIdx >= 0) {
          data.daily_checkins = data.daily_checkins.map((c) =>
            c.date === date ? { ...c, studied: isCompleted ? 1 : 0 } : c
          );
        } else {
          data.daily_checkins = [...data.daily_checkins, { date, studied: isCompleted ? 1 : 0, ate_healthy: 0 }];
        }
      }

      return isCompleted;
    }, "ritual_logs");
  }

  async function toggleStudyDay(dateStr) {
    const studyRitual = data.rituals.find((r) => r.name.toLowerCase().includes("study"));
    if (studyRitual) {
      return toggleRitualLog(dateStr, studyRitual.id);
    }
    if (isDemo) {
      const existing = data.daily_checkins.find((c) => c.date === dateStr);
      const nextVal = existing?.studied ? 0 : 1;
      if (existing) {
        data.daily_checkins = data.daily_checkins.map((c) => (c.date === dateStr ? { ...c, studied: nextVal } : c));
      } else {
        data.daily_checkins = [...data.daily_checkins, { date: dateStr, studied: nextVal, ate_healthy: 0 }];
      }
      return Boolean(nextVal);
    }
    return enqueueWrite(async () => {
      requireSession();
      const raw = await fetchRawTables(["daily_checkins", "rituals"]);
      const remoteStudy = raw.rituals.find((e) => e.data.name.toLowerCase().includes("study"))?.data;
      if (remoteStudy) {
        // Delegate inside outer queue? Never call enqueueWrite inside enqueueWrite; handle directly.
        const logsRaw = await fetchRawTables(["ritual_logs"]);
        const existingLog = logsRaw.ritual_logs.find(
          (e) => e.data.date === dateStr && e.data.ritual_id === remoteStudy.id
        );
        let isCompleted = false;
        let nextLogs = logsRaw.ritual_logs.map((e) => e.data);
        if (existingLog?.data.completed) {
          await deleteRowsAt("ritual_logs", [existingLog.rowNumber]);
          nextLogs = logsRaw.ritual_logs.filter((e) => e.rowNumber !== existingLog.rowNumber).map((e) => e.data);
          isCompleted = false;
        } else if (existingLog) {
          const updated = { ...existingLog.data, completed: 1 };
          await updateRowAt("ritual_logs", existingLog.rowNumber, updated);
          nextLogs = logsRaw.ritual_logs.map((e) => (e.rowNumber === existingLog.rowNumber ? updated : e.data));
          isCompleted = true;
        } else {
          const inserted = { date: dateStr, ritual_id: remoteStudy.id, completed: 1 };
          await appendRows("ritual_logs", [inserted]);
          nextLogs = [...nextLogs, inserted];
          isCompleted = true;
        }
        const cEntry = raw.daily_checkins.find((e) => e.data.date === dateStr);
        let nextCheckins = raw.daily_checkins.map((e) => e.data);
        if (cEntry) {
          const updatedCheckin = { ...cEntry.data, studied: isCompleted ? 1 : 0 };
          await updateRowAt("daily_checkins", cEntry.rowNumber, updatedCheckin);
          nextCheckins = raw.daily_checkins.map((e) => (e.rowNumber === cEntry.rowNumber ? updatedCheckin : e.data));
        } else {
          const insertedCheckin = { date: dateStr, studied: isCompleted ? 1 : 0, ate_healthy: 0 };
          await appendRows("daily_checkins", [insertedCheckin]);
          nextCheckins = [...nextCheckins, insertedCheckin];
        }
        applyRawTable("rituals", raw.rituals);
        data.ritual_logs = nextLogs;
        data.daily_checkins = nextCheckins;
        return isCompleted;
      }

      const existing = raw.daily_checkins.find((e) => e.data.date === dateStr);
      const nextVal = existing?.data.studied ? 0 : 1;
      let nextCheckins = raw.daily_checkins.map((e) => e.data);
      if (existing) {
        const updated = { ...existing.data, studied: nextVal };
        await updateRowAt("daily_checkins", existing.rowNumber, updated);
        nextCheckins = raw.daily_checkins.map((e) => (e.rowNumber === existing.rowNumber ? updated : e.data));
      } else {
        const inserted = { date: dateStr, studied: nextVal, ate_healthy: 0 };
        await appendRows("daily_checkins", [inserted]);
        nextCheckins = [...nextCheckins, inserted];
      }
      data.daily_checkins = nextCheckins;
      return Boolean(nextVal);
    });
  }

  async function getRitualLogsForDates(dates) {
    const map = {};
    const dateSet = new Set(dates);
    dates.forEach((d) => {
      map[d] = new Set();
    });
    for (const log of data.ritual_logs) {
      if (log.completed && dateSet.has(log.date)) {
        if (!map[log.date]) map[log.date] = new Set();
        map[log.date].add(log.ritual_id);
      }
    }
    return map;
  }

  async function getRitualLogsForMonth(ritualId, year, month) {
    const prefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
    const rid = Number(ritualId);
    const out = new Set();
    for (const log of data.ritual_logs) {
      if (log.ritual_id === rid && log.completed && log.date.startsWith(prefix)) {
        out.add(log.date);
      }
    }
    return out;
  }

  async function getProgressStreakStats() {
    const studyIds = new Set(
      data.rituals.filter((r) => r.name.toLowerCase().includes("study")).map((r) => r.id)
    );
    const dates = [];
    for (const log of data.ritual_logs) {
      if (log.completed && studyIds.has(log.ritual_id)) dates.push(log.date);
    }
    for (const c of data.daily_checkins) {
      if (c.studied) dates.push(c.date);
    }
    return calculateContinuousStreaks(dates);
  }

  // ───────────── TAGS ─────────────
  async function listTags(kind) {
    return sortTags(data.tags.filter((t) => t.kind === kind));
  }

  async function searchTags(kind, query) {
    const q = String(query || "").toLowerCase();
    return sortTags(data.tags.filter((t) => t.kind === kind && t.name.toLowerCase().includes(q)));
  }

  async function getOrCreateTag(kind, name) {
    const trimmed = String(name || "").trim();
    const existingLocal = data.tags.find(
      (t) => t.kind === kind && t.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (existingLocal) return existingLocal;

    if (isDemo) {
      const tag = { id: maxId(data.tags) + 1, kind, name: trimmed, usage_count: 0 };
      data.tags = [...data.tags, tag];
      return tag;
    }

    return enqueueWrite(async () => {
      requireSession();
      const tag = { id: generateUniqueId("tags"), kind, name: trimmed, usage_count: 0 };
      const range = await appendRows("tags", [tag]);
      recordAppendedRows("tags", [tag], range);
      return tag;
    }, "tags");
  }

  async function bumpTagUsage(tagId) {
    const id = Number(tagId);
    if (!id) return;
    if (isDemo) {
      data.tags = data.tags.map((t) => (t.id === id ? { ...t, usage_count: t.usage_count + 1 } : t));
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const target = await resolveRowById("tags", id);
      if (!target) return;
      const updated = { ...target.data, usage_count: target.data.usage_count + 1 };
      await updateRowAt("tags", target.rowNumber, updated);
      setTableCache(
        "tags",
        (rowEntries.tags || []).map((e) => (e.data.id === id ? { rowNumber: e.rowNumber, data: updated } : e)),
        Boolean(rowEntriesFresh.tags)
      );
    }, "tags");
  }

  // ───────────── LEARNING NOTES ─────────────
  async function listLearningNotes(date) {
    return sortLearningNotes(data.learning_notes.filter((n) => n.date === date));
  }

  async function saveLearningEntry(id, date, body) {
    const ts = sqlNow();
    if (isDemo) {
      if (id) {
        data.learning_notes = data.learning_notes.map((n) =>
          n.id === Number(id) ? { ...n, body, updated_at: ts } : n
        );
        return Number(id);
      }
      const nextId = maxId(data.learning_notes) + 1;
      data.learning_notes = [...data.learning_notes, { id: nextId, date, body, created_at: ts, updated_at: ts }];
      return nextId;
    }

    return enqueueWrite(async () => {
      requireSession();
      if (id) {
        const target = await resolveRowById("learning_notes", id);
        if (!target) {
          throw new SheetsError("NOT_FOUND", "This learning note no longer exists in Google Sheets. Please refresh.");
        }
        const updated = { ...target.data, body, updated_at: ts };
        await updateRowAt("learning_notes", target.rowNumber, updated);
        setTableCache(
          "learning_notes",
          (rowEntries.learning_notes || []).map((e) =>
            e.data.id === Number(id) ? { rowNumber: e.rowNumber, data: updated } : e
          ),
          Boolean(rowEntriesFresh.learning_notes)
        );
        return Number(id);
      }
      const nextId = generateUniqueId("learning_notes");
      const inserted = { id: nextId, date, body, created_at: ts, updated_at: ts };
      const range = await appendRows("learning_notes", [inserted]);
      recordAppendedRows("learning_notes", [inserted], range);
      return nextId;
    }, "learning_notes");
  }

  async function deleteLearningEntry(id) {
    const targetId = Number(id);
    if (isDemo) {
      data.learning_notes = data.learning_notes.filter((n) => n.id !== targetId);
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const target = await resolveRowById("learning_notes", targetId);
      if (!target) return;
      await deleteRowsAt("learning_notes", [target.rowNumber]);
      recordDeletedRows("learning_notes", [target.rowNumber]);
    }, "learning_notes");
  }

  // ───────────── BUY ITEMS ─────────────
  async function listBuyItems() {
    return sortBuyItems(data.buy_items);
  }

  async function addBuyItem(title, priceMin = 0, priceMax = 0) {
    const cleanTitle = title.trim();
    const min = Number(priceMin) || 0;
    const max = Number(priceMax) || 0;
    const ts = sqlNow();
    if (isDemo) {
      const id = maxId(data.buy_items) + 1;
      const sort_order = data.buy_items.reduce((m, b) => Math.max(m, b.sort_order), 0) + 1;
      data.buy_items = [...data.buy_items, { id, title: cleanTitle, completed: 0, price_min: min, price_max: max, sort_order, created_at: ts }];
      return id;
    }
    return enqueueWrite(async () => {
      requireSession();
      const id = generateUniqueId("buy_items");
      const sort_order = data.buy_items.reduce((m, b) => Math.max(m, b.sort_order), 0) + 1;
      const inserted = { id, title: cleanTitle, completed: 0, price_min: min, price_max: max, sort_order, created_at: ts };
      const range = await appendRows("buy_items", [inserted]);
      recordAppendedRows("buy_items", [inserted], range);
      return id;
    }, "buy_items");
  }

  async function updateBuyItem(id, title, priceMin = 0, priceMax = 0) {
    const targetId = Number(id);
    const cleanTitle = title.trim();
    const min = Number(priceMin) || 0;
    const max = Number(priceMax) || 0;
    if (isDemo) {
      data.buy_items = data.buy_items.map((b) =>
        b.id === targetId ? { ...b, title: cleanTitle, price_min: min, price_max: max } : b
      );
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const target = await resolveRowById("buy_items", targetId);
      if (!target) {
        throw new SheetsError("NOT_FOUND", "This buy item no longer exists in Google Sheets. Please refresh.");
      }
      const updated = { ...target.data, title: cleanTitle, price_min: min, price_max: max };
      await updateRowAt("buy_items", target.rowNumber, updated);
      setTableCache(
        "buy_items",
        (rowEntries.buy_items || []).map((e) => (e.data.id === targetId ? { rowNumber: e.rowNumber, data: updated } : e)),
        Boolean(rowEntriesFresh.buy_items)
      );
    }, "buy_items");
  }

  async function reorderBuyItems(orderedPending) {
    if (isDemo) {
      const map = new Map(orderedPending.map((b, i) => [Number(b.id), i + 1]));
      data.buy_items = data.buy_items.map((b) => (map.has(b.id) ? { ...b, sort_order: map.get(b.id) } : b));
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const entries = rowEntriesFresh.buy_items
        ? rowEntries.buy_items
        : (await fetchRawTables(["buy_items"])).buy_items;
      const map = new Map(orderedPending.map((b, i) => [Number(b.id), i + 1]));
      const updates = [];
      const lastCol = columnLetter(TABLE_COLUMNS.buy_items.length);
      const nextEntries = entries.map((e) => {
        if (map.has(e.data.id)) {
          const updated = { ...e.data, sort_order: map.get(e.data.id) };
          updates.push({
            range: `buy_items!A${e.rowNumber}:${lastCol}${e.rowNumber}`,
            majorDimension: "ROWS",
            values: [rowToValues("buy_items", updated)],
          });
          return { rowNumber: e.rowNumber, data: updated };
        }
        return e;
      });
      await batchUpdateRanges(updates);
      setTableCache("buy_items", nextEntries, Boolean(rowEntriesFresh.buy_items));
    }, "buy_items");
  }

  async function updateBuyItemOrder(id, newOrder) {
    const targetId = Number(id);
    if (isDemo) {
      data.buy_items = data.buy_items.map((b) => (b.id === targetId ? { ...b, sort_order: Number(newOrder) } : b));
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const target = await resolveRowById("buy_items", targetId);
      if (!target) {
        throw new SheetsError("NOT_FOUND", "This buy item no longer exists in Google Sheets. Please refresh.");
      }
      const updated = { ...target.data, sort_order: Number(newOrder) };
      await updateRowAt("buy_items", target.rowNumber, updated);
      setTableCache(
        "buy_items",
        (rowEntries.buy_items || []).map((e) => (e.data.id === targetId ? { rowNumber: e.rowNumber, data: updated } : e)),
        Boolean(rowEntriesFresh.buy_items)
      );
    }, "buy_items");
  }

  async function toggleBuyItem(id) {
    const targetId = Number(id);
    if (isDemo) {
      data.buy_items = data.buy_items.map((b) =>
        b.id === targetId ? { ...b, completed: b.completed ? 0 : 1 } : b
      );
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const target = await resolveRowById("buy_items", targetId);
      if (!target) {
        throw new SheetsError("NOT_FOUND", "This buy item no longer exists in Google Sheets. Please refresh.");
      }
      const updated = { ...target.data, completed: target.data.completed ? 0 : 1 };
      await updateRowAt("buy_items", target.rowNumber, updated);
      setTableCache(
        "buy_items",
        (rowEntries.buy_items || []).map((e) => (e.data.id === targetId ? { rowNumber: e.rowNumber, data: updated } : e)),
        Boolean(rowEntriesFresh.buy_items)
      );
    }, "buy_items");
  }

  async function deleteBuyItem(id) {
    const targetId = Number(id);
    if (isDemo) {
      data.buy_items = data.buy_items.filter((b) => b.id !== targetId);
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const target = await resolveRowById("buy_items", targetId);
      if (!target) return;
      await deleteRowsAt("buy_items", [target.rowNumber]);
      recordDeletedRows("buy_items", [target.rowNumber]);
    }, "buy_items");
  }

  // ───────────── TASKS ─────────────
  async function listTasks() {
    return sortTasks(data.tasks);
  }

  async function addTask({
    title,
    description = "",
    dueDate = todayISO(),
    dueTime = "09:00",
    priority = "medium",
    category = "General",
    repeat = "none",
    googleEventId = null,
  }) {
    const ts = sqlNow();
    const rowBase = {
      title: title.trim(),
      description: description.trim(),
      due_date: dueDate,
      due_time: dueTime,
      priority,
      category,
      repeat,
      completed: 0,
      google_event_id: googleEventId || null,
      created_at: ts,
    };
    if (isDemo) {
      const id = maxId(data.tasks) + 1;
      data.tasks = [...data.tasks, { id, ...rowBase }];
      return id;
    }
    return enqueueWrite(async () => {
      requireSession();
      const id = generateUniqueId("tasks");
      const inserted = { id, ...rowBase };
      const range = await appendRows("tasks", [inserted]);
      recordAppendedRows("tasks", [inserted], range);
      return id;
    }, "tasks");
  }

  async function updateTask(
    id,
    { title, description, dueDate, dueTime, priority, category, repeat, googleEventId }
  ) {
    const targetId = Number(id);
    if (isDemo) {
      data.tasks = data.tasks.map((t) =>
        t.id === targetId
          ? {
              ...t,
              title: title.trim(),
              description: description.trim(),
              due_date: dueDate,
              due_time: dueTime,
              priority,
              category,
              repeat,
              google_event_id: googleEventId || null,
            }
          : t
      );
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const target = await resolveRowById("tasks", targetId);
      if (!target) {
        throw new SheetsError("NOT_FOUND", "This task no longer exists in Google Sheets. Please refresh.");
      }
      const updated = {
        ...target.data,
        title: title.trim(),
        description: description.trim(),
        due_date: dueDate,
        due_time: dueTime,
        priority,
        category,
        repeat,
        google_event_id: googleEventId || null,
      };
      await updateRowAt("tasks", target.rowNumber, updated);
      setTableCache(
        "tasks",
        (rowEntries.tasks || []).map((e) => (e.data.id === targetId ? { rowNumber: e.rowNumber, data: updated } : e)),
        Boolean(rowEntriesFresh.tasks)
      );
    }, "tasks");
  }

  async function toggleTask(id) {
    const targetId = Number(id);
    if (isDemo) {
      data.tasks = data.tasks.map((t) => {
        if (t.id !== targetId) return t;
        if (t.completed === 0 && (t.repeat === "daily" || t.repeat === "day_by_day")) {
          const baseDate = t.due_date >= todayISO() ? t.due_date : todayISO();
          return { ...t, due_date: addDays(baseDate, 1), completed: 0 };
        }
        return { ...t, completed: t.completed ? 0 : 1 };
      });
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const target = await resolveRowById("tasks", targetId);
      if (!target) {
        throw new SheetsError("NOT_FOUND", "This task no longer exists in Google Sheets. Please refresh.");
      }
      const t = target.data;
      const updated =
        t.completed === 0 && (t.repeat === "daily" || t.repeat === "day_by_day")
          ? { ...t, due_date: addDays(t.due_date >= todayISO() ? t.due_date : todayISO(), 1), completed: 0 }
          : { ...t, completed: t.completed ? 0 : 1 };
      await updateRowAt("tasks", target.rowNumber, updated);
      setTableCache(
        "tasks",
        (rowEntries.tasks || []).map((e) => (e.data.id === targetId ? { rowNumber: e.rowNumber, data: updated } : e)),
        Boolean(rowEntriesFresh.tasks)
      );
    }, "tasks");
  }

  async function deleteTask(id) {
    const targetId = Number(id);
    if (isDemo) {
      data.tasks = data.tasks.filter((t) => t.id !== targetId);
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const target = await resolveRowById("tasks", targetId);
      if (!target) return;
      await deleteRowsAt("tasks", [target.rowNumber]);
      recordDeletedRows("tasks", [target.rowNumber]);
    }, "tasks");
  }

  // ───────────── SETTLEMENTS ─────────────
  async function listSettlements() {
    return sortSettlements(data.settlements);
  }

  async function addSettlement({ direction, person, amount, note = "", linkedExpenseId = null }) {
    const ts = sqlNow();
    const rowBase = {
      direction,
      person: person.trim(),
      amount: Number(amount) || 0,
      note: note.trim(),
      settled: 0,
      created_at: ts,
      linked_expense_id: linkedExpenseId ? Number(linkedExpenseId) : null,
    };
    if (isDemo) {
      const id = maxId(data.settlements) + 1;
      data.settlements = [...data.settlements, { id, ...rowBase }];
      return id;
    }
    return enqueueWrite(async () => {
      requireSession();
      const id = generateUniqueId("settlements");
      const inserted = { id, ...rowBase };
      const range = await appendRows("settlements", [inserted]);
      recordAppendedRows("settlements", [inserted], range);
      return id;
    }, "settlements");
  }

  async function toggleSettlement(id) {
    const targetId = Number(id);
    if (isDemo) {
      data.settlements = data.settlements.map((st) =>
        st.id === targetId ? { ...st, settled: st.settled ? 0 : 1 } : st
      );
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const target = await resolveRowById("settlements", targetId);
      if (!target) {
        throw new SheetsError("NOT_FOUND", "This settlement no longer exists in Google Sheets. Please refresh.");
      }
      const updated = { ...target.data, settled: target.data.settled ? 0 : 1 };
      await updateRowAt("settlements", target.rowNumber, updated);
      setTableCache(
        "settlements",
        (rowEntries.settlements || []).map((e) =>
          e.data.id === targetId ? { rowNumber: e.rowNumber, data: updated } : e
        ),
        Boolean(rowEntriesFresh.settlements)
      );
    }, "settlements");
  }

  async function deleteSettlement(id) {
    const targetId = Number(id);
    if (isDemo) {
      data.settlements = data.settlements.filter((st) => st.id !== targetId);
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const target = await resolveRowById("settlements", targetId);
      if (!target) return;
      await deleteRowsAt("settlements", [target.rowNumber]);
      recordDeletedRows("settlements", [target.rowNumber]);
    }, "settlements");
  }

  // ───────────── NOTES ─────────────
  async function listNotes() {
    return sortNotes(data.notes);
  }

  async function saveNote(note) {
    const ts = sqlNow();
    if (isDemo) {
      if (note.id) {
        data.notes = data.notes.map((n) =>
          n.id === Number(note.id) ? { ...n, title: note.title, body: note.body, updated_at: ts } : n
        );
        return Number(note.id);
      }
      const id = maxId(data.notes) + 1;
      data.notes = [...data.notes, { id, title: note.title, body: note.body, created_at: ts, updated_at: ts }];
      return id;
    }
    return enqueueWrite(async () => {
      requireSession();
      if (note.id) {
        const target = await resolveRowById("notes", note.id);
        if (!target) {
          throw new SheetsError("NOT_FOUND", "This note no longer exists in Google Sheets. Please refresh.");
        }
        const updated = { ...target.data, title: note.title, body: note.body, updated_at: ts };
        await updateRowAt("notes", target.rowNumber, updated);
        setTableCache(
          "notes",
          (rowEntries.notes || []).map((e) =>
            e.data.id === Number(note.id) ? { rowNumber: e.rowNumber, data: updated } : e
          ),
          Boolean(rowEntriesFresh.notes)
        );
        return Number(note.id);
      }
      const id = generateUniqueId("notes");
      const inserted = { id, title: note.title, body: note.body, created_at: ts, updated_at: ts };
      const range = await appendRows("notes", [inserted]);
      recordAppendedRows("notes", [inserted], range);
      return id;
    }, "notes");
  }

  async function deleteNote(id) {
    const targetId = Number(id);
    if (isDemo) {
      data.notes = data.notes.filter((n) => n.id !== targetId);
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const target = await resolveRowById("notes", targetId);
      if (!target) return;
      await deleteRowsAt("notes", [target.rowNumber]);
      recordDeletedRows("notes", [target.rowNumber]);
    }, "notes");
  }

  // ───────────── EXPENSES & REPORTS ─────────────
  function tagNameMap() {
    const map = new Map();
    for (const t of data.tags) map.set(Number(t.id), t.name);
    return map;
  }

  async function getEntriesForDate(date) {
    const tMap = tagNameMap();
    const breakdownCounts = new Map();
    for (const b of data.expense_breakdown_items) {
      breakdownCounts.set(b.expense_id, (breakdownCounts.get(b.expense_id) || 0) + 1);
    }
    return data.expenses
      .filter((e) => e.date === date)
      .sort((a, b) => b.id - a.id)
      .map((e) => ({
        id: e.id,
        date: e.date,
        type: e.type,
        category_id: e.category_id,
        category_name: e.category_id ? tMap.get(Number(e.category_id)) || null : null,
        title: e.title,
        amount: e.amount,
        note: e.note || "",
        exclude_from_reports: e.exclude_from_reports ? 1 : 0,
        breakdown_count: breakdownCounts.get(e.id) || 0,
      }));
  }

  async function getBreakdownItems(expenseId) {
    const eid = Number(expenseId);
    return data.expense_breakdown_items
      .filter((b) => b.expense_id === eid)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((b) => ({ id: b.id, label: b.label, amount: b.amount }));
  }

  async function getCarriedForwardBalance(date) {
    let total = 0;
    for (const e of data.expenses) {
      if (e.date < date) {
        total += e.type === "income" ? e.amount : -e.amount;
      }
    }
    return total;
  }

  async function getTotalAccountBalance() {
    let total = 0;
    for (const e of data.expenses) {
      total += e.type === "income" ? e.amount : -e.amount;
    }
    return total;
  }

  async function getDayTotals(date) {
    let income = 0;
    let expense = 0;
    for (const e of data.expenses) {
      if (e.date === date) {
        if (e.type === "income") income += e.amount;
        else if (e.type === "expense") expense += e.amount;
      }
    }
    return { income, expense };
  }

  async function getMonthlySummary(year, month) {
    const prefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
    let income = 0;
    let expense = 0;
    for (const e of data.expenses) {
      if (e.date.startsWith(prefix) && !e.exclude_from_reports) {
        if (e.type === "income") income += e.amount;
        else if (e.type === "expense") expense += e.amount;
      }
    }
    return { income, expense };
  }

  function buildMonthlyCategoryReport(type, year, month) {
    const prefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
    const tMap = tagNameMap();
    const totals = new Map();
    for (const e of data.expenses) {
      if (e.type !== type || !e.date.startsWith(prefix) || e.exclude_from_reports) continue;
      const cat = (e.category_id ? tMap.get(Number(e.category_id)) : null) || "Uncategorised";
      totals.set(cat, (totals.get(cat) || 0) + e.amount);
    }
    return Array.from(totals.entries())
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total);
  }

  function buildCategoryHistory(type, category, monthPrefix) {
    const tMap = tagNameMap();
    const prefix = monthPrefix ? `${monthPrefix}-` : null;
    return data.expenses
      .filter((e) => {
        if (e.type !== type || e.exclude_from_reports) return false;
        const cat = (e.category_id ? tMap.get(Number(e.category_id)) : null) || "Uncategorised";
        if (cat !== category) return false;
        if (prefix && !e.date.startsWith(prefix)) return false;
        return true;
      })
      .sort((a, b) => {
        const dCmp = b.date.localeCompare(a.date);
        return dCmp !== 0 ? dCmp : b.id - a.id;
      })
      .map((e) => ({ id: e.id, date: e.date, title: e.title, amount: e.amount, note: e.note || "" }));
  }

  async function getMonthlyExpenseReport(year, month) {
    return buildMonthlyCategoryReport("expense", year, month);
  }

  async function getCategorySpendHistory(category, monthPrefix) {
    return buildCategoryHistory("expense", category, monthPrefix);
  }

  async function getMonthlyIncomeReport(year, month) {
    return buildMonthlyCategoryReport("income", year, month);
  }

  async function getCategoryIncomeHistory(category, monthPrefix) {
    return buildCategoryHistory("income", category, monthPrefix);
  }

  async function addExpense(entry) {
    const cleanEntry = {
      date: entry.date,
      type: entry.type,
      category_id: entry.categoryId ? Number(entry.categoryId) : null,
      title: entry.title,
      amount: Number(entry.amount) || 0,
      note: entry.note || "",
      exclude_from_reports: entry.excludeFromReports ? 1 : 0,
    };
    const breakdownInput = Array.isArray(entry.breakdown) ? entry.breakdown : [];

    if (isDemo) {
      const id = maxId(data.expenses) + 1;
      data.expenses = [...data.expenses, { id, ...cleanEntry }];
      if (breakdownInput.length) {
        let nextBId = maxId(data.expense_breakdown_items) + 1;
        const items = breakdownInput.map((item, i) => ({
          id: nextBId++,
          expense_id: id,
          label: item.label,
          amount: Number(item.amount) || 0,
          sort_order: i,
        }));
        data.expense_breakdown_items = [...data.expense_breakdown_items, ...items];
      }
      if (cleanEntry.category_id) {
        data.tags = data.tags.map((t) =>
          t.id === cleanEntry.category_id ? { ...t, usage_count: t.usage_count + 1 } : t
        );
      }
      return id;
    }

    return enqueueWrite(async () => {
      requireSession();
      const id = generateUniqueId("expenses");
      const inserted = { id, ...cleanEntry };
      const items = breakdownInput.map((item, i) => ({
        id: generateUniqueId("expense_breakdown_items"),
        expense_id: id,
        label: item.label,
        amount: Number(item.amount) || 0,
        sort_order: i,
      }));

      // Send expense (and optional breakdown) in parallel — 1 network round trip instead of 4!
      const [expRange, breakdownRange] = await Promise.all([
        appendRows("expenses", [inserted]),
        items.length ? appendRows("expense_breakdown_items", items) : Promise.resolve(null),
      ]);

      recordAppendedRows("expenses", [inserted], expRange);
      if (items.length) {
        recordAppendedRows("expense_breakdown_items", items, breakdownRange);
      }

      // Bump tag usage asynchronously without blocking the save UI.
      if (cleanEntry.category_id) {
        const tagId = cleanEntry.category_id;
        bumpTagUsage(tagId).catch(() => {});
      }

      return id;
    }, "expenses");
  }

  async function addSplitExpense({ myEntry, advanceEntry, settlementEntry }) {
    const cleanMine = {
      date: myEntry.date,
      type: myEntry.type,
      category_id: myEntry.categoryId ? Number(myEntry.categoryId) : null,
      title: myEntry.title,
      amount: Number(myEntry.amount) || 0,
      note: myEntry.note || "",
      exclude_from_reports: 0,
    };
    const cleanAdvance = {
      date: advanceEntry.date,
      type: advanceEntry.type,
      category_id: advanceEntry.categoryId ? Number(advanceEntry.categoryId) : null,
      title: advanceEntry.title,
      amount: Number(advanceEntry.amount) || 0,
      note: advanceEntry.note || "",
      exclude_from_reports: 1,
    };
    const ts = sqlNow();

    if (isDemo) {
      const myId = maxId(data.expenses) + 1;
      const advId = myId + 1;
      data.expenses = [...data.expenses, { id: myId, ...cleanMine }, { id: advId, ...cleanAdvance }];
      const stId = maxId(data.settlements) + 1;
      const stRow = {
        id: stId,
        direction: settlementEntry.direction || "get",
        person: settlementEntry.person.trim(),
        amount: Number(settlementEntry.amount) || 0,
        note: (settlementEntry.note || "").trim(),
        settled: 0,
        created_at: ts,
        linked_expense_id: advId,
      };
      data.settlements = [...data.settlements, stRow];
      return { myId, advanceId: advId, settlementId: stId };
    }

    return enqueueWrite(async () => {
      requireSession();
      const myId = generateUniqueId("expenses");
      const advId = generateUniqueId("expenses");
      const stId = generateUniqueId("settlements");
      const myRow = { id: myId, ...cleanMine };
      const advRow = { id: advId, ...cleanAdvance };
      const stRow = {
        id: stId,
        direction: settlementEntry.direction || "get",
        person: settlementEntry.person.trim(),
        amount: Number(settlementEntry.amount) || 0,
        note: (settlementEntry.note || "").trim(),
        settled: 0,
        created_at: ts,
        linked_expense_id: advId,
      };

      // Write both expense rows in a single append AND the settlement in parallel (~1 round trip total).
      const [expRange, stRange] = await Promise.all([
        appendRows("expenses", [myRow, advRow]),
        appendRows("settlements", [stRow]),
      ]);

      recordAppendedRows("expenses", [myRow, advRow], expRange);
      recordAppendedRows("settlements", [stRow], stRange);

      if (cleanMine.category_id) {
        bumpTagUsage(cleanMine.category_id).catch(() => {});
      }

      return { myId, advanceId: advId, settlementId: stId };
    }, "expenses");
  }

  async function updateExpense(id, entry) {
    const targetId = Number(id);
    const cleanPatch = {
      date: entry.date,
      type: entry.type,
      category_id: entry.categoryId ? Number(entry.categoryId) : null,
      title: entry.title,
      amount: Number(entry.amount) || 0,
      note: entry.note || "",
      exclude_from_reports: entry.excludeFromReports ? 1 : 0,
    };
    const breakdownInput = Array.isArray(entry.breakdown) ? entry.breakdown : [];

    if (isDemo) {
      data.expenses = data.expenses.map((e) => (e.id === targetId ? { ...e, ...cleanPatch } : e));
      data.expense_breakdown_items = data.expense_breakdown_items.filter((b) => b.expense_id !== targetId);
      if (breakdownInput.length) {
        let nextBId = maxId(data.expense_breakdown_items) + 1;
        data.expense_breakdown_items = [
          ...data.expense_breakdown_items,
          ...breakdownInput.map((item, i) => ({
            id: nextBId++,
            expense_id: targetId,
            label: item.label,
            amount: Number(item.amount) || 0,
            sort_order: i,
          })),
        ];
      }
      if (cleanPatch.category_id) {
        data.tags = data.tags.map((t) =>
          t.id === cleanPatch.category_id ? { ...t, usage_count: t.usage_count + 1 } : t
        );
      }
      return;
    }

    return enqueueWrite(async () => {
      requireSession();
      const target = await resolveRowById("expenses", targetId);
      if (!target) {
        throw new SheetsError("NOT_FOUND", "This expense no longer exists in Google Sheets. Please refresh.");
      }

      const updated = { ...target.data, ...cleanPatch };
      const updateTask = updateRowAt("expenses", target.rowNumber, updated);

      const hasCachedBreakdowns =
        rowEntriesFresh.expense_breakdown_items &&
        (rowEntries.expense_breakdown_items || []).some((e) => e.data.expense_id === targetId);
      if (!breakdownInput.length && !hasCachedBreakdowns) {
        await updateTask;
      } else {
        const [, bRaw] = await Promise.all([updateTask, fetchRawTables(["expense_breakdown_items"])]);
        const oldBreakdownRows = bRaw.expense_breakdown_items
          .filter((e) => e.data.expense_id === targetId)
          .map((e) => e.rowNumber);
        if (oldBreakdownRows.length) {
          await deleteRowsAt("expense_breakdown_items", oldBreakdownRows);
        }
        const keptBreakdowns = bRaw.expense_breakdown_items
          .filter((e) => e.data.expense_id !== targetId)
          .map((e) => e.data);
        let nextBreakdowns = keptBreakdowns;
        if (breakdownInput.length) {
          const items = breakdownInput.map((item, i) => ({
            id: generateUniqueId("expense_breakdown_items"),
            expense_id: targetId,
            label: item.label,
            amount: Number(item.amount) || 0,
            sort_order: i,
          }));
          await appendRows("expense_breakdown_items", items);
          nextBreakdowns = [...keptBreakdowns, ...items];
          rowEntriesFresh.expense_breakdown_items = false;
        } else {
          setTableCache(
            "expense_breakdown_items",
            bRaw.expense_breakdown_items.filter((e) => e.data.expense_id !== targetId),
            false
          );
        }
        data.expense_breakdown_items = nextBreakdowns;
      }

      if (cleanPatch.category_id) {
        bumpTagUsage(cleanPatch.category_id).catch(() => {});
      }

      setTableCache(
        "expenses",
        (rowEntries.expenses || []).map((e) => (e.data.id === targetId ? { rowNumber: e.rowNumber, data: updated } : e)),
        Boolean(rowEntriesFresh.expenses)
      );
    }, "expenses");
  }

  async function deleteExpense(id) {
    const targetId = Number(id);
    if (isDemo) {
      data.expense_breakdown_items = data.expense_breakdown_items.filter((b) => b.expense_id !== targetId);
      data.expenses = data.expenses.filter((e) => e.id !== targetId);
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const target = await resolveRowById("expenses", targetId);
      const hasBreakdowns = (data.expense_breakdown_items || []).some((b) => b.expense_id === targetId);
      if (target) {
        await deleteRowsAt("expenses", [target.rowNumber]);
        recordDeletedRows("expenses", [target.rowNumber]);
      }
      if (hasBreakdowns) {
        const bRaw = await fetchRawTables(["expense_breakdown_items"]);
        const breakdownRows = bRaw.expense_breakdown_items
          .filter((e) => e.data.expense_id === targetId)
          .map((e) => e.rowNumber);
        if (breakdownRows.length) await deleteRowsAt("expense_breakdown_items", breakdownRows);
        setTableCache(
          "expense_breakdown_items",
          bRaw.expense_breakdown_items.filter((e) => e.data.expense_id !== targetId),
          false
        );
      }
    }, "expenses");
  }

  // ───────────── PERIODS ─────────────
  async function getAllPeriodDays() {
    return [...data.period_days].sort((a, b) => a.date.localeCompare(b.date));
  }

  async function togglePeriodDay(date) {
    if (isDemo) {
      const exists = data.period_days.some((p) => p.date === date);
      data.period_days = exists
        ? data.period_days.filter((p) => p.date !== date)
        : [...data.period_days, { date }];
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const entries = rowEntriesFresh.period_days
        ? rowEntries.period_days
        : (await fetchRawTables(["period_days"])).period_days;
      const existing = entries.filter((e) => e.data.date === date);
      if (existing.length) {
        const delRows = existing.map((e) => e.rowNumber);
        await deleteRowsAt("period_days", delRows);
        setTableCache("period_days", entries, Boolean(rowEntriesFresh.period_days));
        recordDeletedRows("period_days", delRows);
      } else {
        const range = await appendRows("period_days", [{ date }]);
        setTableCache("period_days", entries, Boolean(rowEntriesFresh.period_days));
        recordAppendedRows("period_days", [{ date }], range);
      }
    }, "period_days");
  }

  async function markPeriodFromStart(startDate) {
    const range = Array.from({ length: PERIOD_SPAN_DAYS }, (_, i) => addDays(startDate, i));
    const months = [...new Set(range.map((d) => d.slice(0, 7)))];

    const computeNext = (currentRows) => {
      let nextSet = new Set(currentRows.map((r) => r.date));
      for (const monthPrefix of months) {
        const existingInMonth = Array.from(nextSet).filter((d) => d.startsWith(monthPrefix));
        const incomingInMonth = range.filter((d) => d.startsWith(monthPrefix));
        const union = new Set([...existingInMonth, ...incomingInMonth]);
        if (union.size > PERIOD_SPAN_DAYS) {
          for (const d of existingInMonth) nextSet.delete(d);
        }
      }
      for (const d of range) nextSet.add(d);
      return Array.from(nextSet)
        .sort()
        .map((date) => ({ date }));
    };

    if (isDemo) {
      data.period_days = computeNext(data.period_days);
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const entries = rowEntriesFresh.period_days
        ? rowEntries.period_days
        : (await fetchRawTables(["period_days"])).period_days;
      const nextRows = computeNext(entries.map((e) => e.data));
      await replaceTableSafely("period_days", entries, nextRows);
      setTableCache(
        "period_days",
        nextRows.map((d, i) => ({ rowNumber: i + 2, data: d })),
        true
      );
    }, "period_days");
  }

  async function clearPeriodRun(date) {
    const findRun = (rows) => {
      const marked = new Set(rows.map((r) => r.date));
      let start = date;
      while (marked.has(addDays(start, -1))) start = addDays(start, -1);
      const toDelete = new Set();
      let cursor = start;
      while (marked.has(cursor)) {
        toDelete.add(cursor);
        cursor = addDays(cursor, 1);
      }
      return toDelete;
    };

    if (isDemo) {
      const toDelete = findRun(data.period_days);
      data.period_days = data.period_days.filter((p) => !toDelete.has(p.date));
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const entries = rowEntriesFresh.period_days
        ? rowEntries.period_days
        : (await fetchRawTables(["period_days"])).period_days;
      const toDelete = findRun(entries.map((e) => e.data));
      const rowNums = entries.filter((e) => toDelete.has(e.data.date)).map((e) => e.rowNumber);
      if (rowNums.length) {
        await deleteRowsAt("period_days", rowNums);
        setTableCache("period_days", entries, Boolean(rowEntriesFresh.period_days));
        recordDeletedRows("period_days", rowNums);
      }
    }, "period_days");
  }

  async function setMonthPeriodDays(monthPrefix, newDates) {
    const computeNext = (rows) => {
      const kept = rows.filter((r) => !r.date.startsWith(monthPrefix));
      const incoming = newDates.slice(0, PERIOD_SPAN_DAYS).map((date) => ({ date }));
      const unique = new Map();
      for (const r of [...kept, ...incoming]) unique.set(r.date, r);
      return Array.from(unique.values()).sort((a, b) => a.date.localeCompare(b.date));
    };

    if (isDemo) {
      data.period_days = computeNext(data.period_days);
      return;
    }
    return enqueueWrite(async () => {
      requireSession();
      const entries = rowEntriesFresh.period_days
        ? rowEntries.period_days
        : (await fetchRawTables(["period_days"])).period_days;
      const nextRows = computeNext(entries.map((e) => e.data));
      await replaceTableSafely("period_days", entries, nextRows);
      setTableCache(
        "period_days",
        nextRows.map((d, i) => ({ rowNumber: i + 2, data: d })),
        true
      );
    }, "period_days");
  }

  return {
    configureSession,
    clearSession,
    getSessionInfo,
    findOrCreateSpreadsheet,
    refreshAll,
    refreshTables,
    seedDefaultsIfEmpty,
    migrateLocalData,
    getProfile,
    saveProfile,
    listRituals,
    addRitual,
    updateRitual,
    deleteRitual,
    reorderRituals,
    toggleRitualLog,
    toggleStudyDay,
    getRitualLogsForDates,
    getRitualLogsForMonth,
    getProgressStreakStats,
    listTags,
    searchTags,
    getOrCreateTag,
    bumpTagUsage,
    listLearningNotes,
    saveLearningEntry,
    deleteLearningEntry,
    listBuyItems,
    addBuyItem,
    updateBuyItem,
    reorderBuyItems,
    updateBuyItemOrder,
    toggleBuyItem,
    deleteBuyItem,
    listTasks,
    addTask,
    updateTask,
    toggleTask,
    deleteTask,
    listSettlements,
    addSettlement,
    toggleSettlement,
    deleteSettlement,
    listNotes,
    saveNote,
    deleteNote,
    getEntriesForDate,
    getBreakdownItems,
    getCarriedForwardBalance,
    getTotalAccountBalance,
    getDayTotals,
    getMonthlySummary,
    getMonthlyExpenseReport,
    getCategorySpendHistory,
    getMonthlyIncomeReport,
    getCategoryIncomeHistory,
    addExpense,
    addSplitExpense,
    updateExpense,
    deleteExpense,
    getAllPeriodDays,
    togglePeriodDay,
    markPeriodFromStart,
    clearPeriodRun,
    setMonthPeriodDays,
  };
}

export const sheetsStore = createSheetsStore();
