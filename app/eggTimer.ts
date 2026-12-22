"use client";

/**
 * The egg timer's memory: the countdown, and every dragon that has hatched.
 *
 * It lives outside the Clock app on purpose. A real timer keeps going when you
 * put it down, so leaving the app, or even reloading the page, must not stop it.
 */

import { useSyncExternalStore } from "react";
import { playSound } from "./sound";

const TIMER_KEY = "tian-iphone-egg-timer-v1";
// The same key the first version used, so nobody's hatchlings are lost.
const NEST_KEY = "tian-iphone-dragon-codex-v1";
const NEST_LIMIT = 60;
export const MAX_MINUTES = 60;

/** `from` is the shortest timer, in minutes, that can hatch this dragon. */
export const DRAGONS = [
  { id: "moss", name: "Mossling", from: 0, note: "Sleeps under old roots and wakes when it rains." },
  { id: "ember", name: "Emberkin", from: 0, note: "Its first sneeze can toast exactly one marshmallow." },
  { id: "moon", name: "Moonwhisk", from: 15, note: "Collects unfinished dreams and returns them by sunrise." },
  { id: "storm", name: "Stormtail", from: 15, note: "A tiny thunderstorm follows wherever its tail points." },
  { id: "crystal", name: "Starshard", from: 45, note: "Hatched from a piece of fallen night." },
] as const;

export type DragonKind = (typeof DRAGONS)[number]["id"];
export const PATTERNS = ["stripe", "speckle", "crest", "glow"] as const;
export type DragonPattern = (typeof PATTERNS)[number];
const TRAITS = ["brave", "curious", "dreamy", "mischief", "gentle"] as const;
type DragonTrait = (typeof TRAITS)[number];

export type Hatchling = {
  id: string;
  kind: DragonKind;
  hatchedAt: string;
  minutes: number;
  bond: number;
  trait: DragonTrait;
  pattern: DragonPattern;
  seed: number;
};

export const FIRST_WORDS: Record<DragonTrait, string> = {
  brave: "Ready when you are.",
  curious: "What’s that? And that?",
  dreamy: "I dreamed of you.",
  mischief: "Catch me!",
  gentle: "Hi, friend.",
};

/**
 * idle: waiting to be wound. running / paused: counting. done: it rang, and the
 * egg is still shut. out: a dragon is sitting in the shell.
 */
export type EggPhase = "idle" | "running" | "paused" | "done" | "out";
export type EggState = {
  phase: EggPhase;
  /** What the timer was set to, in ms. */
  total: number;
  /** Time left while paused, in ms. */
  left: number;
  endsAt: number;
  kind: DragonKind;
  activeId: string | null;
  nest: Hatchling[];
};

const MINUTE = 60_000;
const fresh: EggState = { phase: "idle", total: 5 * MINUTE, left: 5 * MINUTE, endsAt: 0, kind: "moss", activeId: null, nest: [] };
let state = fresh;
let hydrated = false;
let alarm: number | null = null;
const listeners = new Set<() => void>();

const known = <T extends string>(list: readonly T[], value: unknown): value is T => list.includes(value as T);
const KIND_IDS = DRAGONS.map((dragon) => dragon.id);

function hash(value: string) {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) result = Math.imul(result ^ value.charCodeAt(index), 16777619);
  return result >>> 0;
}

function hydrateHatchling(value: unknown): Hatchling | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<Hatchling>;
  if (typeof raw.id !== "string" || !known(KIND_IDS, raw.kind)) return null;
  const seed = typeof raw.seed === "number" ? raw.seed : hash(raw.id);
  return {
    id: raw.id,
    kind: raw.kind,
    hatchedAt: typeof raw.hatchedAt === "string" ? raw.hatchedAt : new Date().toISOString(),
    minutes: typeof raw.minutes === "number" ? raw.minutes : 5,
    bond: typeof raw.bond === "number" ? Math.max(1, Math.min(99, raw.bond)) : 1,
    trait: known(TRAITS, raw.trait) ? raw.trait : TRAITS[seed % TRAITS.length],
    pattern: known(PATTERNS, raw.pattern) ? raw.pattern : PATTERNS[Math.floor(seed / 7) % PATTERNS.length],
    seed,
  };
}

function read(key: string): unknown {
  try { return JSON.parse(window.localStorage.getItem(key) ?? "null"); }
  catch { return null; }
}

function write(key: string, value: unknown) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* Private windows still get a timer, just not a memory. */ }
}

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  const nest = read(NEST_KEY);
  const saved = read(TIMER_KEY) as Partial<EggState> | null;
  state = { ...fresh, nest: Array.isArray(nest) ? nest.map(hydrateHatchling).filter((item): item is Hatchling => item !== null) : [] };
  if (saved && typeof saved.total === "number" && known(KIND_IDS, saved.kind)) {
    if (saved.phase === "running" && typeof saved.endsAt === "number") state = { ...state, phase: "running", total: saved.total, endsAt: saved.endsAt, kind: saved.kind };
    else if (saved.phase === "paused" && typeof saved.left === "number") state = { ...state, phase: "paused", total: saved.total, left: saved.left, kind: saved.kind };
    else if (saved.phase === "done" && typeof saved.activeId === "string" && state.nest.some((item) => item.id === saved.activeId)) state = { ...state, phase: "done", total: saved.total, kind: saved.kind, activeId: saved.activeId };
  }
  setAlarm();
}

function commit(next: Partial<EggState>) {
  const nestChanged = next.nest !== undefined && next.nest !== state.nest;
  state = { ...state, ...next };
  const { nest, ...timer } = state;
  write(TIMER_KEY, timer);
  if (nestChanged) write(NEST_KEY, nest);
  setAlarm();
  listeners.forEach((listener) => listener());
}

function setAlarm() {
  if (alarm !== null) window.clearTimeout(alarm);
  alarm = state.phase === "running" ? window.setTimeout(finish, Math.max(0, state.endsAt - Date.now())) : null;
}

/** A dragon you have not met is twice as likely; longer timers open rarer eggs. */
function pickKind(minutes: number): DragonKind {
  const pool = DRAGONS.filter((dragon) => minutes >= dragon.from).flatMap((dragon) => {
    const weight = (state.nest.some((item) => item.kind === dragon.id) ? 1 : 2) * (dragon.from > 0 ? 2 : 1);
    return Array<DragonKind>(weight).fill(dragon.id);
  });
  return pool[Math.floor(Math.random() * pool.length)];
}

function finish() {
  alarm = null;
  if (state.phase !== "running") return;
  if (Date.now() < state.endsAt - 40) { setAlarm(); return; }
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const seed = hash(id);
  const hatchling: Hatchling = {
    id,
    kind: state.kind,
    hatchedAt: new Date(state.endsAt).toISOString(),
    minutes: state.total / MINUTE,
    bond: 1,
    trait: TRAITS[seed % TRAITS.length],
    pattern: PATTERNS[Math.floor(seed / 7) % PATTERNS.length],
    seed,
  };
  commit({ phase: "done", activeId: id, nest: [hatchling, ...state.nest].slice(0, NEST_LIMIT) });
  playSound("chime");
  navigator.vibrate?.([120, 70, 120, 70, 180]);
}

export const timeLeft = (egg: EggState) => egg.phase === "running"
  ? Math.max(0, egg.endsAt - Date.now())
  : egg.phase === "paused" ? egg.left : egg.phase === "idle" ? egg.total : 0;

export const eggTimer = {
  /** Wind the egg and let it go. Rewinding a running egg keeps the dragon if it still fits. */
  start(minutes: number) {
    const total = minutes * MINUTE;
    const current = DRAGONS.find((dragon) => dragon.id === state.kind);
    const keep = (state.phase === "running" || state.phase === "paused") && current !== undefined && minutes >= current.from;
    commit({ phase: "running", total, endsAt: Date.now() + total, kind: keep ? state.kind : pickKind(minutes), activeId: null });
  },
  pause() {
    if (state.phase === "running") commit({ phase: "paused", left: timeLeft(state) });
  },
  resume() {
    if (state.phase === "paused") commit({ phase: "running", endsAt: Date.now() + state.left });
  },
  /** Back to an unwound egg, whatever was happening. */
  reset() {
    commit({ phase: "idle", activeId: null });
  },
  /** The shell has opened. */
  open() {
    if (state.phase === "done") commit({ phase: "out" });
  },
  visit(id: string) {
    const hatchling = state.nest.find((item) => item.id === id);
    if (hatchling && (state.phase === "idle" || state.phase === "out" || state.phase === "done")) commit({ phase: "out", kind: hatchling.kind, activeId: id });
  },
  befriend(id: string) {
    commit({ nest: state.nest.map((item) => item.id === id ? { ...item, bond: Math.min(99, item.bond + 1) } : item) });
  },
};

function subscribe(listener: () => void) {
  hydrate();
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
const snapshot = () => { hydrate(); return state; };

export function useEggTimer() {
  return useSyncExternalStore(subscribe, snapshot, () => fresh);
}
