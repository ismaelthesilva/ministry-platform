"use client";
/**
 * The device's copy of the library. Changes apply here first, so the app works
 * for guests and offline. When an account owns the device copy, each change is
 * also queued and sent to the server; the server's reply becomes the new copy.
 */
import { useMemo, useSyncExternalStore } from "react";
import {
  applyOp,
  applyOps,
  syncPlan,
  uploadOps,
  type LibraryOp,
} from "@/features/library/ops";
import { MAX_OPS_PER_REQUEST } from "@/features/library/schemas";
import {
  emptyLibrary,
  normalizePlanSlug,
  type Library,
} from "@/features/library/types";

const KEY = "veni:library";
/** Bookmarks saved by the first release, before there was a library. */
const LEGACY_BOOKMARKS = "veni:bookmarks";
const API = "/api/v1/me/library";

export interface Queued {
  id: string;
  op: LibraryOp;
}

export interface DeviceState {
  /** Account this copy is synced with; null while it belongs to a guest. */
  owner: string | null;
  library: Library;
  outbox: Queued[];
}

const fresh = (owner: string | null = null): DeviceState => ({
  owner,
  library: emptyLibrary(),
  outbox: [],
});

const listeners = new Set<() => void>();
/** Used when storage is blocked: the session still works, it just won't persist. */
let memory: string | null = null;

function readRaw(): string | null {
  try {
    return localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

function legacyBookmarks(): Library["bookmarks"] {
  try {
    const v = JSON.parse(localStorage.getItem(LEGACY_BOOKMARKS) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** Old plan slugs become the current ones; plans that were removed are dropped. */
export function migrateLibraryPlans(lib: Library): Library {
  const progress: Library["progress"] = [];
  for (const p of Array.isArray(lib.progress) ? lib.progress : []) {
    const plan = normalizePlanSlug(p?.plan);
    if (!plan || !(p.day >= 1)) continue;
    if (!progress.some((x) => x.plan === plan && x.day === p.day)) {
      progress.push({ ...p, plan });
    }
  }
  return { ...lib, progress, plan: normalizePlanSlug(lib.plan) };
}

function migrateOutbox(outbox: Queued[]): Queued[] {
  return outbox.flatMap((q) => {
    const op = q?.op;
    if (!op) return [];
    if (op.type === "progress.add") {
      const plan = normalizePlanSlug(op.progress?.plan);
      return plan
        ? [{ ...q, op: { ...op, progress: { ...op.progress, plan } } }]
        : [];
    }
    if (op.type === "progress.remove") {
      const plan = normalizePlanSlug(op.plan);
      return plan ? [{ ...q, op: { ...op, plan } }] : [];
    }
    if (op.type === "plan.select") {
      return [{ ...q, op: { ...op, plan: normalizePlanSlug(op.plan) } }];
    }
    return [q];
  });
}

export function parseState(raw: string | null): DeviceState {
  if (raw === null) {
    const state = fresh();
    if (typeof window !== "undefined") {
      state.library.bookmarks = legacyBookmarks();
    }
    return state;
  }
  try {
    const v = JSON.parse(raw) as Partial<DeviceState>;
    return {
      owner: v.owner ?? null,
      library: migrateLibraryPlans({ ...emptyLibrary(), ...v.library }),
      outbox: migrateOutbox(Array.isArray(v.outbox) ? v.outbox : []),
    };
  } catch {
    return fresh(); // corrupt value
  }
}

export const readState = () => parseState(readRaw());

function write(state: DeviceState) {
  const raw = JSON.stringify(state);
  try {
    localStorage.setItem(KEY, raw);
    localStorage.removeItem(LEGACY_BOOKMARKS);
    memory = null;
  } catch {
    memory = raw;
  }
  listeners.forEach((cb) => cb());
}

const queued = (op: LibraryOp): Queued => ({
  id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
  op,
});

export function mutate(...ops: LibraryOp[]) {
  const s = readState();
  write({
    owner: s.owner,
    library: applyOps(s.library, ops),
    outbox: s.owner ? [...s.outbox, ...ops.map(queued)] : s.outbox,
  });
  if (s.owner) void flush(s.owner);
}

/** Forget everything on this device (used on sign-out). */
export function clearDevice() {
  write(fresh());
}

/** Line the device copy up with the session, then sync. */
export function connect(userId: string | null): Promise<boolean> {
  const s = readState();
  switch (syncPlan(s.owner, userId)) {
    case "guest":
      return Promise.resolve(false);
    case "upload":
      write({
        owner: userId,
        library: s.library,
        outbox: uploadOps(s.library).map(queued),
      });
      break;
    case "replace":
      write(fresh(userId));
      break;
    case "resume":
      break;
  }
  return flush(userId!);
}

let running: Promise<boolean> | null = null;
/** Account of a request made while a send was in progress. */
let waiting: string | null = null;

/** Send queued changes. Resolves true when the queue is empty and in sync. */
export function flush(userId: string): Promise<boolean> {
  waiting = userId;
  running ??= drain().finally(() => {
    running = null;
  });
  return running;
}

/**
 * A request that arrives during a send gets its own attempt afterwards, even if
 * that send failed (the connection may be back, or the account may differ).
 */
async function drain(): Promise<boolean> {
  let ok = false;
  while (waiting) {
    const userId = waiting;
    waiting = null;
    ok = await send(userId);
  }
  return ok;
}

async function send(userId: string): Promise<boolean> {
  let size = MAX_OPS_PER_REQUEST;
  for (;;) {
    const start = readState();
    if (start.owner !== userId) return false;
    const batch = start.outbox.slice(0, size);

    let res: Response;
    let server: Library;
    try {
      res = await fetch(API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-veni-user": userId,
        },
        body: JSON.stringify({ ops: batch.map((q) => q.op) }),
      });
      if (res.status === 400 && batch.length > 0) {
        // Find the change the server rejects, drop only that one, carry on.
        if (batch.length > 1) size = 1;
        else drop(userId, batch);
        continue;
      }
      if (!res.ok) return false; // signed out or server trouble: keep the queue
      server = (await res.json()) as Library;
    } catch {
      return false; // offline
    }

    const now = readState();
    if (now.owner !== userId) return false;
    const sent = new Set(batch.map((q) => q.id));
    const outbox = now.outbox.filter((q) => !sent.has(q.id));
    write({
      owner: userId,
      // Re-apply what was queued while the request was in flight.
      library: outbox.reduce((lib, q) => applyOp(lib, q.op), server),
      outbox,
    });
    if (outbox.length === 0) return true;
  }
}

function drop(userId: string, batch: Queued[]) {
  const s = readState();
  if (s.owner !== userId) return;
  const ids = new Set(batch.map((q) => q.id));
  write({ ...s, outbox: s.outbox.filter((q) => !ids.has(q.id)) });
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) cb(); // another tab changed it
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

const noop = () => () => {};

/** `ready` is false on the server and during hydration, so markup matches. */
export function useDeviceState(): DeviceState & { ready: boolean } {
  const ready = useSyncExternalStore(
    noop,
    () => true,
    () => false
  );
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const state = useMemo(
    () => (ready ? parseState(raw) : fresh()),
    [raw, ready]
  );
  return { ...state, ready };
}
