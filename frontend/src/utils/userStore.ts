import {
  CheckHistoryEntry,
  PreflightResult,
  StoredFileEntry,
  UserProfile,
} from "../types";

const USERS_STORAGE_KEY = "beforesubmit_accounts_v1";
const ACTIVE_SESSION_KEY = "beforesubmit_active_user_v1";
const DB_NAME = "beforesubmit_workspace_db";
const DB_VERSION = 1;
const STORE_HISTORY = "history_runs";
const STORE_DRAFTS = "user_drafts";

interface StoredAccountRecord extends UserProfile {
  passwordHint: string;
}

interface UserDraftRecord {
  userEmail: string;
  updatedAt: string;
  files: StoredFileEntry[];
}

// Safe fallback in-memory map if IndexedDB is restricted in strict private mode
const memoryHistoryFallback = new Map<string, CheckHistoryEntry[]>();
const memoryDraftFallback = new Map<string, StoredFileEntry[]>();

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function readAccounts(): StoredAccountRecord[] {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredAccountRecord[]): void {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // ignore storage quota errors
  }
}

export function getActiveSessionUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.email === "string" && typeof parsed.name === "string") {
      return {
        email: normalizeEmail(parsed.email),
        name: parsed.name,
        createdAt: parsed.createdAt || new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function setActiveSessionUser(profile: UserProfile | null): void {
  try {
    if (!profile) {
      localStorage.removeItem(ACTIVE_SESSION_KEY);
    } else {
      localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(profile));
    }
  } catch {
    // ignore
  }
}

export function registerAccount(
  name: string,
  email: string,
  password: string
): { ok: true; user: UserProfile } | { ok: false; errorKey: "exists" | "invalid" } {
  const cleanName = name.trim();
  const cleanEmail = normalizeEmail(email);
  if (!cleanName || !cleanEmail.includes("@") || password.length < 4) {
    return { ok: false, errorKey: "invalid" };
  }

  const accounts = readAccounts();
  if (accounts.some((a) => a.email === cleanEmail)) {
    return { ok: false, errorKey: "exists" };
  }

  const profile: UserProfile = {
    email: cleanEmail,
    name: cleanName,
    createdAt: new Date().toISOString(),
  };

  accounts.push({ ...profile, passwordHint: password });
  writeAccounts(accounts);
  setActiveSessionUser(profile);
  return { ok: true, user: profile };
}

export function signInAccount(
  email: string,
  password: string
):
  | { ok: true; user: UserProfile }
  | { ok: false; errorKey: "not_found" | "wrong_password" | "invalid" } {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail.includes("@") || !password) {
    return { ok: false, errorKey: "invalid" };
  }

  const accounts = readAccounts();
  const found = accounts.find((a) => a.email === cleanEmail);
  if (!found) {
    return { ok: false, errorKey: "not_found" };
  }
  if (found.passwordHint !== password) {
    return { ok: false, errorKey: "wrong_password" };
  }

  const profile: UserProfile = {
    email: found.email,
    name: found.name,
    createdAt: found.createdAt,
  };
  setActiveSessionUser(profile);
  return { ok: true, user: profile };
}

export function signOutAccount(): void {
  setActiveSessionUser(null);
}

// --- IndexedDB Per-User Isolated History & Document Storage ---

function openWorkspaceDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_HISTORY)) {
        const store = db.createObjectStore(STORE_HISTORY, { keyPath: "id" });
        store.createIndex("by_user", "userEmail", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_DRAFTS)) {
        db.createObjectStore(STORE_DRAFTS, { keyPath: "userEmail" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("IndexedDB error"));
  });
}

function filesToStoredEntries(files: File[]): StoredFileEntry[] {
  return files.map((f) => ({
    name: f.name,
    type: f.type,
    lastModified: f.lastModified,
    size: f.size,
    blob: f.slice(0, f.size, f.type),
  }));
}

export function storedEntriesToFiles(entries?: StoredFileEntry[]): File[] {
  if (!entries || entries.length === 0) return [];
  return entries.map(
    (e) => new File([e.blob], e.name, { type: e.type, lastModified: e.lastModified })
  );
}

export async function saveUserDraftFiles(
  userEmail: string,
  files: File[]
): Promise<void> {
  const cleanEmail = normalizeEmail(userEmail);
  const stored = filesToStoredEntries(files);
  memoryDraftFallback.set(cleanEmail, stored);

  try {
    const db = await openWorkspaceDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFTS, "readwrite");
      const store = tx.objectStore(STORE_DRAFTS);
      const record: UserDraftRecord = {
        userEmail: cleanEmail,
        updatedAt: new Date().toISOString(),
        files: stored,
      };
      store.put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Memory fallback already updated
  }
}

export async function loadUserDraftFiles(userEmail: string): Promise<File[]> {
  const cleanEmail = normalizeEmail(userEmail);
  try {
    const db = await openWorkspaceDb();
    const record = await new Promise<UserDraftRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFTS, "readonly");
      const store = tx.objectStore(STORE_DRAFTS);
      const req = store.get(cleanEmail);
      req.onsuccess = () => {
        db.close();
        resolve(req.result as UserDraftRecord | undefined);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
    if (record && Array.isArray(record.files)) {
      return storedEntriesToFiles(record.files);
    }
  } catch {
    const mem = memoryDraftFallback.get(cleanEmail);
    if (mem) return storedEntriesToFiles(mem);
  }
  return [];
}

export async function saveUserHistoryEntry(
  userEmail: string,
  result: PreflightResult,
  files: File[]
): Promise<CheckHistoryEntry> {
  const cleanEmail = normalizeEmail(userEmail);
  const entry: CheckHistoryEntry = {
    id: `${cleanEmail}::${result.run_id}`,
    userEmail: cleanEmail,
    createdAt: new Date().toISOString(),
    fileNames: files.map((f) => f.name),
    result,
    storedFiles: filesToStoredEntries(files),
  };

  const existingMem = memoryHistoryFallback.get(cleanEmail) || [];
  memoryHistoryFallback.set(cleanEmail, [
    entry,
    ...existingMem.filter((item) => item.id !== entry.id),
  ]);

  try {
    const db = await openWorkspaceDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_HISTORY, "readwrite");
      const store = tx.objectStore(STORE_HISTORY);
      store.put(entry);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Memory fallback already updated
  }

  return entry;
}

export async function listUserHistoryEntries(
  userEmail: string
): Promise<CheckHistoryEntry[]> {
  const cleanEmail = normalizeEmail(userEmail);
  try {
    const db = await openWorkspaceDb();
    const entries = await new Promise<CheckHistoryEntry[]>((resolve, reject) => {
      const tx = db.transaction(STORE_HISTORY, "readonly");
      const index = tx.objectStore(STORE_HISTORY).index("by_user");
      const req = index.getAll(IDBKeyRange.only(cleanEmail));
      req.onsuccess = () => {
        db.close();
        resolve((req.result as CheckHistoryEntry[]) || []);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
    return entries.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch {
    return memoryHistoryFallback.get(cleanEmail) || [];
  }
}

export async function deleteUserHistoryEntry(
  userEmail: string,
  entryId: string
): Promise<void> {
  const cleanEmail = normalizeEmail(userEmail);
  const mem = memoryHistoryFallback.get(cleanEmail) || [];
  memoryHistoryFallback.set(
    cleanEmail,
    mem.filter((e) => e.id !== entryId)
  );

  try {
    const db = await openWorkspaceDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_HISTORY, "readwrite");
      const store = tx.objectStore(STORE_HISTORY);
      const getReq = store.get(entryId);
      getReq.onsuccess = () => {
        const rec = getReq.result as CheckHistoryEntry | undefined;
        if (rec && rec.userEmail === cleanEmail) {
          store.delete(entryId);
        }
      };
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // ignore
  }
}

export async function clearAllUserHistory(userEmail: string): Promise<void> {
  const cleanEmail = normalizeEmail(userEmail);
  memoryHistoryFallback.set(cleanEmail, []);

  try {
    const entries = await listUserHistoryEntries(cleanEmail);
    const db = await openWorkspaceDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_HISTORY, "readwrite");
      const store = tx.objectStore(STORE_HISTORY);
      for (const e of entries) {
        if (e.userEmail === cleanEmail) {
          store.delete(e.id);
        }
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // ignore
  }
}
