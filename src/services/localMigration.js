// ─────────────────────────────────────────────────────────────
// Read-Only Local SQLite Reader for Safe One-Time Migration
//
// NEVER writes to or deletes from local SQLite databases.
// Local data stays preserved as a backup until verified in Google Sheets.
// ─────────────────────────────────────────────────────────────

import * as SQLite from "expo-sqlite";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { TABLE_NAMES, normalizeEmail } from "./sheetsStore";

const LEGACY_DB_NAME = "daybook.db";
const LEGACY_OWNER_KEY = "@winnie_legacy_db_owner";
const LAST_EMAIL_KEY = "@winnie_last_email";

export function migrationVerifiedKey(email) {
  return `@winnie_sheets_migrated_v1:${normalizeEmail(email)}`;
}

export function accountDbName(email) {
  const raw = normalizeEmail(email) || "local";
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const slug = raw.replace(/[^a-z0-9]+/g, "").slice(0, 20) || "user";
  return `winnie_${slug}_${(hash >>> 0).toString(16)}.db`;
}

const USER_DATA_TABLES = [
  "expenses",
  "notes",
  "learning_notes",
  "buy_items",
  "tasks",
  "settlements",
  "period_days",
  "ritual_logs",
  "daily_checkins",
];

async function readAllTablesFromDb(db) {
  const tables = {};
  let userRowCount = 0;
  for (const name of TABLE_NAMES) {
    if (name === "profile") continue;
    try {
      const rows = await db.getAllAsync(`SELECT * FROM ${name}`);
      tables[name] = Array.isArray(rows) ? rows : [];
      if (USER_DATA_TABLES.includes(name)) userRowCount += tables[name].length;
    } catch (_) {
      tables[name] = [];
    }
  }
  return { tables, userRowCount };
}

function mergeLocalSnapshots(primary, legacy) {
  const merged = {};
  for (const name of TABLE_NAMES) {
    if (name === "profile") continue;
    const pRows = primary[name] || [];
    const lRows = legacy[name] || [];
    merged[name] = pRows.length > 0 ? pRows : lRows;
  }
  return merged;
}

export async function isMigrationVerified(email) {
  const norm = normalizeEmail(email);
  if (!norm) return true;
  try {
    const val = await AsyncStorage.getItem(migrationVerifiedKey(norm));
    return Boolean(val);
  } catch {
    return false;
  }
}

export async function markMigrationVerified(email, summary) {
  const norm = normalizeEmail(email);
  if (!norm) return;
  await AsyncStorage.setItem(
    migrationVerifiedKey(norm),
    JSON.stringify({
      verifiedAt: new Date().toISOString(),
      ...summary,
    })
  );
}

/**
 * Reads existing local SQLite data strictly for the given Gmail account
 * (never touches another account's database and never deletes local data).
 */
export async function readLocalDataForAccount(email) {
  const norm = normalizeEmail(email);
  if (!norm) return { tables: null, userRowCount: 0 };

  let primaryTables = {};
  let primaryUserRows = 0;
  let db = null;

  try {
    db = await SQLite.openDatabaseAsync(accountDbName(norm));
    const res = await readAllTablesFromDb(db);
    primaryTables = res.tables;
    primaryUserRows = res.userRowCount;
  } catch (err) {
    console.log("[Migration] Could not read account local DB:", err?.message || err);
  } finally {
    if (db) {
      try {
        await db.closeAsync();
      } catch (_) {}
    }
  }

  // Only inspect the old shared daybook.db if this exact email previously owned it.
  let legacyTables = {};
  let legacyUserRows = 0;
  try {
    const [legacyOwner, lastEmail] = await Promise.all([
      AsyncStorage.getItem(LEGACY_OWNER_KEY),
      AsyncStorage.getItem(LAST_EMAIL_KEY),
    ]);
    const owner = normalizeEmail(legacyOwner || lastEmail);
    if (owner && owner === norm && primaryUserRows === 0) {
      let legacyDb = null;
      try {
        legacyDb = await SQLite.openDatabaseAsync(LEGACY_DB_NAME);
        const res = await readAllTablesFromDb(legacyDb);
        legacyTables = res.tables;
        legacyUserRows = res.userRowCount;
      } catch (_) {
        // Legacy DB does not exist or cannot be opened.
      } finally {
        if (legacyDb) {
          try {
            await legacyDb.closeAsync();
          } catch (_) {}
        }
      }
    }
  } catch (_) {}

  const totalUserRows = primaryUserRows + legacyUserRows;
  if (totalUserRows === 0) {
    return { tables: null, userRowCount: 0 };
  }

  return {
    tables: mergeLocalSnapshots(primaryTables, legacyTables),
    userRowCount: totalUserRows,
  };
}
