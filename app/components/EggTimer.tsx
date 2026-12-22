"use client";

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { DRAGONS, FIRST_WORDS, MAX_MINUTES, eggTimer, timeLeft, useEggTimer } from "../eggTimer";
import type { Hatchling } from "../eggTimer";
import { playSound } from "../sound";
import type { EggStage } from "./eggStage";

/**
 * Turn the egg to set a time and let go. While it counts, whoever is inside
 * grows: knock and it knocks back, hold the shell to a light and you can see it.
 * When the time is up the egg opens.
 */

const PRESETS = [1, 5, 25];
const MINUTE = 60_000;
/** Room above the egg for the time, and below it for the buttons, in px. */
const ABOVE = 128;
const BELOW = 78;
const portraits = new Map<string, string>();

const clock = (ms: number) => {
  const seconds = Math.ceil(ms / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
};
const length = (minutes: number) => minutes < 1 ? `${Math.round(minutes * 60)} sec` : `${Math.round(minutes)} min`;
const nameOf = (hatchling: Hatchling) => DRAGONS.find((dragon) => dragon.id === hatchling.kind)!.name;

type Hold = { id: number; x: number; y: number; lastX: number; from: number; turning: boolean; candling: boolean; petting: boolean; stroked: number; timer: number };

export function EggTimer({ base }: { base: string }) {
  const egg = useEggTimer();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<EggStage | null>(null);
  const holdRef = useRef<Hold | null>(null);
  const windRef = useRef(5);
  const [ready, setReady] = useState<"loading" | "ready" | "flat">("loading");
  const [left, setLeft] = useState(() => timeLeft(egg));
  const [winding, setWinding] = useState<number | null>(null);
  const [candling, setCandling] = useState(false);
  const [looked, setLooked] = useState(false);
  const [petted, setPetted] = useState(false);
  const [greeted, setGreeted] = useState<string | null>(null);
  const [nestOpen, setNestOpen] = useState(false);
  const [resting, setResting] = useState(5);
  const active = egg.nest.find((item) => item.id === egg.activeId) ?? null;
  const counting = egg.phase === "running" || egg.phase === "paused";

  // ---------------------------------------------------------------- the stage
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false, stage: EggStage | null = null, observer: ResizeObserver | null = null;
    // Building the scene takes a moment, so let the app finish opening first.
    const timer = window.setTimeout(() => {
      void import("./eggStage").then(({ createEggStage }) => {
        if (gone) return;
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        stage = createEggStage(canvas, base, still, () => { if (!gone) setReady("ready"); });
        stageRef.current = stage;
        stage.listen({
          knock: () => { playSound("knock"); navigator.vibrate?.(9); },
          beat: (beat) => { playSound(beat === "peek" ? "pop" : "lid"); if (beat === "pop") playSound("sparkle"); },
          hatched: () => { eggTimer.open(); },
        });
        const fit = () => { if (canvas.clientWidth > 0) stage?.resize(canvas.clientWidth, canvas.clientHeight, ABOVE, BELOW); };
        observer = new ResizeObserver(fit);
        observer.observe(canvas);
        fit();
        stage.setMinutes(0, true);
        stage.start();
      }).catch(() => { if (!gone) setReady("flat"); });
    }, 260);
    return () => {
      gone = true;
      window.clearTimeout(timer);
      observer?.disconnect();
      stage?.dispose();
      stageRef.current = null;
    };
  }, [base]);

  // ------------------------------------------- keep the egg true to the timer
  const lastTick = useRef(0);
  const activeId = active?.id, activeKind = active?.kind, activePattern = active?.pattern, activeSeed = active?.seed;
  useEffect(() => {
    const stage = stageRef.current;
    if (ready === "flat") { if (egg.phase === "done") eggTimer.open(); return; }
    if (!stage || ready !== "ready") return;
    if (activeKind && activePattern && activeSeed !== undefined) stage.setLook({ kind: activeKind, pattern: activePattern, seed: activeSeed });
    else stage.setLook({ kind: egg.kind, pattern: "crest", seed: 9 });
    stage.setRunning(egg.phase === "running");
    if (egg.phase === "done") { stage.setMinutes(0); stage.candle(false); stage.hatch(); }
    else if (egg.phase === "out") stage.showDragon();
  }, [activeId, activeKind, activePattern, activeSeed, egg.kind, egg.phase, ready]);

  // It speaks first; what you can do with it comes after.
  useEffect(() => {
    if (egg.phase !== "out" || !activeId) return;
    const timer = window.setTimeout(() => setGreeted(activeId), 3200);
    return () => window.clearTimeout(timer);
  }, [activeId, egg.phase]);

  const wasOut = useRef(false);
  useEffect(() => {
    const isOut = egg.phase === "out" || egg.phase === "done";
    if (wasOut.current && !isOut) stageRef.current?.shut();
    wasOut.current = isOut;
  }, [egg.phase]);

  useEffect(() => {
    if (ready !== "ready" || egg.phase !== "idle" || winding !== null) return;
    windRef.current = resting;
    stageRef.current?.setProgress(0);
    stageRef.current?.setMinutes(resting);
  }, [egg.phase, ready, resting, winding]);

  useEffect(() => {
    const update = () => {
      const now = timeLeft(egg);
      setLeft(now);
      if (egg.phase !== "running" && egg.phase !== "paused") return;
      const stage = stageRef.current;
      stage?.setProgress(1 - now / Math.max(1, egg.total));
      if (!holdRef.current?.turning) { windRef.current = now / MINUTE; stage?.setMinutes(windRef.current); }
      const second = Math.ceil(now / 1000);
      // The last five seconds get louder, the way a kitchen timer does.
      if (egg.phase === "running" && second > 0 && second <= 5 && second !== lastTick.current) { lastTick.current = second; playSound("tick"); }
    };
    const first = window.setTimeout(update, 0);
    const timer = window.setInterval(update, 100);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, [egg, ready]);

  // ---------------------------------------------------------------- winding
  const wind = useCallback((value: number) => {
    const before = Math.round(windRef.current);
    windRef.current = Math.max(0, Math.min(MAX_MINUTES, value));
    const whole = Math.round(windRef.current);
    if (whole !== before) { playSound("ratchet"); navigator.vibrate?.(4); }
    setWinding(whole);
    stageRef.current?.setMinutes(windRef.current, true);
  }, []);

  const start = useCallback((minutes: number) => {
    setWinding(null);
    setLooked(false);
    lastTick.current = 0;
    playSound("charge");
    navigator.vibrate?.(10);
    stageRef.current?.setMinutes(minutes);
    setResting(minutes);
    eggTimer.start(minutes);
  }, []);

  const letGo = useCallback(() => {
    const minutes = Math.round(windRef.current);
    if (minutes >= 1) { start(minutes); return; }
    setWinding(null);
    playSound("tock");
    eggTimer.reset();
  }, [start]);

  const fresh = () => { playSound("pop"); setPetted(false); eggTimer.reset(); };

  // ---------------------------------------------------------------- hands
  const at = (event: ReactPointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: ((event.clientX - box.left) / box.width) * 2 - 1, y: 1 - ((event.clientY - box.top) / box.height) * 2, scale: box.width / Math.max(1, event.currentTarget.clientWidth) };
  };

  const down = (event: ReactPointerEvent<HTMLElement>) => {
    const stage = stageRef.current;
    if (!stage || holdRef.current || egg.phase === "done") return;
    const { x, y } = at(event);
    const region = stage.region(x, y);
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* A synthetic pointer. */ }
    const hold: Hold = { id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, from: windRef.current, turning: false, candling: false, petting: egg.phase === "out" && region === "head", stroked: 0, timer: 0 };
    if (egg.phase === "out") { stage.look(x, y); stage.touch(); if (hold.petting) { stage.pet(0); playSound("purr"); } }
    else if (region === "egg") {
      stage.press(true);
      if (counting) hold.timer = window.setTimeout(() => {
        if (holdRef.current !== hold || hold.turning) return;
        hold.candling = true;
        setCandling(true); setLooked(true);
        stage.candle(true);
        navigator.vibrate?.(8);
      }, 240);
    }
    holdRef.current = hold;
  };

  const move = (event: ReactPointerEvent<HTMLElement>) => {
    const stage = stageRef.current, hold = holdRef.current;
    if (!stage) return;
    const { x, y, scale } = at(event);
    if (egg.phase === "out" && (hold || event.pointerType !== "touch")) stage.look(x, y);
    if (!hold || hold.id !== event.pointerId) return;
    if (egg.phase === "out") {
      if (!hold.petting) return;
      const travelled = event.clientX - hold.lastX;
      hold.lastX = event.clientX;
      hold.stroked += Math.abs(travelled);
      stage.pet(-x * 0.5);
      if (hold.stroked > 150 * scale) {
        hold.stroked = 0;
        stage.love(); playSound("purr"); navigator.vibrate?.(8); setPetted(true);
        if (active) eggTimer.befriend(active.id);
      }
      return;
    }
    if (hold.candling) return;
    const dx = event.clientX - hold.x;
    if (!hold.turning && Math.abs(dx) > 5 * scale) {
      hold.turning = true;
      window.clearTimeout(hold.timer);
      stage.press(false);
    }
    // Pulling left winds it up: higher numbers come round from the right.
    if (hold.turning) {
      const turn = (hold.x - event.clientX) / (stage.radius() * scale) * (MAX_MINUTES / (Math.PI * 2)) * 1.35;
      wind(hold.from + turn);
    }
  };

  const up = (event: ReactPointerEvent<HTMLElement>) => {
    const stage = stageRef.current, hold = holdRef.current;
    if (!stage || !hold || hold.id !== event.pointerId) return;
    holdRef.current = null;
    window.clearTimeout(hold.timer);
    stage.press(false);
    if (event.pointerType === "touch") stage.lookAway();
    if (hold.turning) { letGo(); return; }
    if (hold.candling) { setCandling(false); stage.candle(false); return; }
    if (event.type === "pointercancel") { stage.unpet(); return; }
    const { x, y } = at(event);
    const region = stage.region(x, y);
    if (egg.phase === "out") {
      stage.unpet();
      if (region === "nose") { stage.sneeze(); window.setTimeout(() => playSound("spark"), 420); }
      else if (region === "body") { stage.giggle(); playSound("zoom"); }
      return;
    }
    if (region !== "egg") return;
    playSound("knock");
    navigator.vibrate?.(9);
    if (egg.phase === "running") stage.knock(); else stage.nudge();
  };

  const keys = (event: ReactKeyboardEvent<HTMLElement>) => {
    const act = event.key === "Enter" || event.key === " ";
    if (egg.phase === "out") {
      if (act && !event.repeat) { event.preventDefault(); stageRef.current?.giggle(); stageRef.current?.love(); playSound("purr"); if (active) eggTimer.befriend(active.id); }
      return;
    }
    if (act) {
      if (event.repeat) return;
      event.preventDefault();
      if (winding !== null || egg.phase === "idle") letGo();
      else if (egg.phase === "running") eggTimer.pause();
      else if (egg.phase === "paused") eggTimer.resume();
      return;
    }
    const steps: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 };
    const next = event.key === "Home" ? 1 : event.key === "End" ? MAX_MINUTES : steps[event.key] ? Math.round(windRef.current) + steps[event.key] : null;
    if (next === null || egg.phase !== "idle") return;
    event.preventDefault();
    wind(Math.max(1, next));
    setResting(Math.max(1, Math.min(MAX_MINUTES, next)));
  };

  // ---------------------------------------------------------------- the nest
  const [, redraw] = useState(0);
  useEffect(() => {
    if (!nestOpen || ready !== "ready") return;
    // One portrait per frame, so opening the nest never stalls.
    let frame = 0;
    const next = () => {
      const missing = egg.nest.find((item) => !portraits.has(item.id));
      if (!missing) return;
      const picture = stageRef.current?.portrait(missing, 220);
      if (!picture) return;
      portraits.set(missing.id, picture);
      redraw((count) => count + 1);
      frame = window.requestAnimationFrame(next);
    };
    const timer = window.setTimeout(() => { frame = window.requestAnimationFrame(next); }, 60);
    return () => { window.clearTimeout(timer); window.cancelAnimationFrame(frame); };
  }, [egg.nest, nestOpen, ready]);

  const unmet = DRAGONS.filter((dragon) => !egg.nest.some((item) => item.kind === dragon.id));
  const visit = (item: Hatchling) => { if (counting) return; setNestOpen(false); setPetted(false); playSound("pop"); eggTimer.visit(item.id); };

  // ---------------------------------------------------------------- words
  const out = egg.phase === "out" && active !== null;
  const shown = winding !== null ? winding * MINUTE : egg.phase === "idle" ? resting * MINUTE : left;
  const hint = out ? (greeted !== active.id ? `“${FIRST_WORDS[active.trait]}”` : petted ? DRAGONS.find((dragon) => dragon.id === active.kind)!.note : "Stroke its head. Tap its nose.")
   
    : winding !== null ? (winding < 1 ? "Let go to cancel" : winding >= 45 ? "Let go to start. This could be a Starshard" : winding >= 15 ? "Let go to start. This could be a rare one" : "Let go to start")
    : egg.phase === "paused" ? "Paused"
    : egg.phase === "running" ? (candling ? "There it is" : looked ? "Knock, and it knocks back" : "Hold the egg to look inside")
    : "Turn the egg, then let go";

  return (
    <section className={`egg-timer is-${egg.phase} ${winding !== null ? "is-winding" : ""} ${candling ? "is-candling" : ""} ${nestOpen ? "is-nest-open" : ""}`} data-kind={out || egg.phase === "done" ? egg.kind : undefined} aria-label="Egg timer">
      <div className="egg-room" aria-hidden="true"><i /><i /></div>
      <canvas ref={canvasRef} className={`egg-canvas ${ready === "loading" ? "" : "is-lit"}`} aria-hidden="true" />
      <div
        className="egg-touch"
        role={egg.phase === "idle" ? "slider" : "button"}
        tabIndex={nestOpen ? -1 : 0}
        aria-label={out ? `Pet ${nameOf(active)}` : egg.phase === "idle" ? "Minutes. Press Enter to start" : egg.phase === "paused" ? "Resume egg timer" : "Pause egg timer"}
        {...(egg.phase === "idle" ? { "aria-valuemin": 1, "aria-valuemax": MAX_MINUTES, "aria-valuenow": Math.max(1, winding ?? resting), "aria-valuetext": `${Math.max(1, winding ?? resting)} minutes` } : {})}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={(event) => { if (event.pointerType !== "touch" && !holdRef.current) stageRef.current?.lookAway(); }}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={keys}
      />

      <header className="egg-words">
        {out
          ? <h2 key={active.id} className="egg-name">{nameOf(active)}</h2>
          : <div className="egg-time" role="timer" aria-label={`${clock(shown)} left`}>{egg.phase === "done" ? "00:00" : clock(shown)}</div>}
        <p key={hint} className="egg-hint">{hint}</p>
      </header>

      {egg.nest.length > 0 && (
        <button className="egg-nest-button" onClick={() => { playSound("tock"); setNestOpen(true); }} aria-label={`Open the nest, ${egg.nest.length} hatched`} tabIndex={nestOpen ? -1 : 0}>
          <svg viewBox="0 0 22 22" aria-hidden="true"><path d="M11 2.6c3.4 0 6.3 5 6.3 9.3a6.3 6.3 0 0 1-12.6 0C4.7 7.6 7.6 2.6 11 2.6Z" /><path d="M5 11.8l2.4-1.5 2.4 1.7 2.4-1.7 2.4 1.7 2.4-1.5" /></svg>
          {egg.nest.length}
        </button>
      )}

      <footer className="egg-actions" inert={nestOpen}>
        {egg.phase === "idle" && PRESETS.map((minutes) => <button key={minutes} onClick={() => start(minutes)} aria-label={`Start ${minutes} minute${minutes > 1 ? "s" : ""}`}>{minutes} min</button>)}
        {counting && <button key="cancel" onClick={() => { playSound("tock"); eggTimer.reset(); }}>Cancel</button>}
        {egg.phase === "running" && <button key="pause" onClick={() => { playSound("tock"); eggTimer.pause(); }}>Pause</button>}
        {egg.phase === "paused" && <button key="resume" className="is-main" onClick={() => { playSound("charge"); eggTimer.resume(); }}>Resume</button>}
        {out && <button key="fresh" onClick={fresh}>New egg</button>}
      </footer>

      <section className="egg-nest" aria-label="Nest" aria-hidden={!nestOpen} inert={!nestOpen}>
        <header><h2>Nest</h2><button onClick={() => { playSound("tock"); setNestOpen(false); }}>Done</button></header>
        <div className="egg-nest-scroll">
          <ul>
            {egg.nest.map((item) => {
              const picture = portraits.get(item.id);
              return (
                <li key={item.id}>
                  <button data-kind={item.kind} onClick={() => visit(item)} disabled={counting} aria-label={`Visit ${nameOf(item)}, hatched after ${length(item.minutes)}`}>
                    <span className="egg-portrait">{picture && <img src={picture} alt="" width={220} height={220} draggable={false} />}</span>
                    <strong>{nameOf(item)}</strong><small>{length(item.minutes)}</small>
                  </button>
                </li>
              );
            })}
            {unmet.map((dragon) => (
              <li key={dragon.id} className="is-unmet">
                <span className="egg-portrait"><svg viewBox="0 0 60 76" aria-hidden="true"><path d="M30 3c14.5 0 26 21 26 40.5C56 60 44.5 73 30 73S4 60 4 43.5C4 24 15.5 3 30 3Z" /></svg></span>
                <strong>Not met yet</strong><small>{dragon.from > 0 ? `${dragon.from} min or longer` : "Any time"}</small>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <p className="egg-live" role="status">{out ? `${nameOf(active)} has hatched` : ""}</p>
    </section>
  );
}
