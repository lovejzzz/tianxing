"use client";

import { useEffect, useRef, useState } from "react";
import { whenPhoneIdle } from "../phoneSettled";

type ImpactDetail = {
  phoneLeft: number;
  phoneWidth: number;
  delay: number;
  duration: number;
};

type FluidParticle = {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  hitAt: number;
  phase: number;
  color: string;
};

type PreparedFluid = {
  width: number;
  height: number;
  dpr: number;
  bounds: DOMRect;
  particles: FluidParticle[];
  target: CanvasRenderingContext2D;
};

const IMPACT_EVENT = "tian:immersive-home";

export function FluidHeartNote() {
  const rootRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLHeadingElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const preparedRef = useRef<PreparedFluid | null>(null);
  const [fluidActive, setFluidActive] = useState(false);
  const [fluidComplete, setFluidComplete] = useState(false);

  useEffect(() => {
    const prepareFluid = () => {
      const root = rootRef.current;
      const canvas = canvasRef.current;
      if (!root || !canvas || window.innerWidth <= 960) return;

      // Droplets are soft and moving; full Retina here only cost the phone frames.
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const target = canvas.getContext("2d");
      // Sample the type from a canvas only as large as the type itself. A
      // second full-viewport, read-back canvas cost tens of megabytes and a
      // long task for pixels that were never read.
      const bounds = root.getBoundingClientRect();
      const left = Math.max(0, Math.floor((bounds.left - 8) * dpr));
      const top = Math.max(0, Math.floor((bounds.top - 8) * dpr));
      const right = Math.min(canvas.width, Math.ceil((bounds.right + 8) * dpr));
      const bottom = Math.min(canvas.height, Math.ceil((bounds.bottom + 8) * dpr));
      if (right <= left || bottom <= top) return;
      const offscreen = document.createElement("canvas");
      offscreen.width = right - left;
      offscreen.height = bottom - top;
      const source = offscreen.getContext("2d", { willReadFrequently: true });
      if (!source || !target) return;
      source.setTransform(dpr, 0, 0, dpr, -left, -top);

      const lines = Array.from(root.querySelectorAll<HTMLElement>("[data-fluid-line]"));
      for (const line of lines) {
        const rect = line.getBoundingClientRect();
        const style = getComputedStyle(line);
        source.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        // Match the DOM's tracking so the liquid copy lands on the set type.
        if ("letterSpacing" in source) (source as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
        source.textBaseline = "top";
        source.fillStyle = style.color;
        source.fillText(line.textContent ?? "", rect.left, rect.top - 1);
      }

      const pixels = source.getImageData(0, 0, offscreen.width, offscreen.height);
      const particles: FluidParticle[] = [];
      const step = Math.max(4, Math.round(4 * dpr));
      const textLeft = bounds.left;
      const textRight = bounds.right;

      for (let sy = 0; sy < pixels.height; sy += step) {
        for (let sx = 0; sx < pixels.width; sx += step) {
          const index = (sy * pixels.width + sx) * 4;
          const alpha = pixels.data[index + 3] / 255;
          if (alpha < .24) continue;
          const x = (left + sx) / dpr;
          const y = (top + sy) / dpr;
          const fromRight = (textRight - x) / Math.max(1, textRight - textLeft);
          particles.push({
            x,
            y,
            px: x,
            py: y,
            vx: 0,
            vy: 0,
            radius: 1.45 + Math.random() * 1.05,
            alpha,
            hitAt: .46 + fromRight * .34 + Math.random() * .03,
            phase: Math.random() * Math.PI * 2,
            color: `rgb(${pixels.data[index]},${pixels.data[index + 1]},${pixels.data[index + 2]})`,
          });
        }
      }

      preparedRef.current = { width, height, dpr, bounds, particles, target };
    };

    // Wait for the opening turn to finish: this sampling is a long task, and
    // inside the turn it dropped frames.
    let cancelIdle: () => void = () => {};
    const schedulePreparation = () => {
      cancelIdle();
      preparedRef.current = null;
      cancelIdle = whenPhoneIdle(prepareFluid, 3000);
    };

    void document.fonts.ready.then(schedulePreparation);
    window.addEventListener("resize", schedulePreparation, { passive: true });

    const handleImpact = (event: Event) => {
      const detail = (event as CustomEvent<ImpactDetail>).detail;
      const copy = copyRef.current;
      // A visitor quick enough to press Home before the idle callback ran
      // still gets the effect; the sampling just happens now instead.
      if (!preparedRef.current && window.innerWidth > 960) {
        cancelIdle();
        prepareFluid();
      }
      const prepared = preparedRef.current;
      if (!copy || !prepared || prepared.width !== window.innerWidth || prepared.height !== window.innerHeight || window.innerWidth <= 960) {
        setFluidComplete(true);
        return;
      }

      if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
      const { dpr, width, height, bounds, particles, target } = prepared;
      const textRight = bounds.right;

      setFluidActive(true);
      const started = performance.now();
      let previous = started;
      const total = detail.delay + detail.duration;
      const phoneStart = detail.phoneLeft;
      const phoneEnd = width / 2 - detail.phoneWidth / 2;
      const textMiddleY = bounds.top + bounds.height * .43;

      const ease = (value: number) => {
        const clamped = Math.min(1, Math.max(0, value));
        return clamped * clamped * (3 - 2 * clamped);
      };
      const frame = (now: number) => {
        const elapsed = now - started;
        // The droplets were tuned at 60 frames a second. Scale each step by the
        // real frame time, or a 120 Hz display runs and fades them twice as fast.
        const step = Math.min(3, Math.max(0, now - previous) / (1000 / 60));
        previous = now;
        const dragX = .974 ** step;
        const dragY = .968 ** step;
        const progress = Math.min(1, Math.max(0, (elapsed - detail.delay) / detail.duration));
        const eased = ease(progress);
        const phoneEdge = phoneStart + (phoneEnd - phoneStart) * eased;

        // Keep the original typography intact until the phone's pressure wave
        // reaches it, then replace only the impacted edge with particles.
        if (progress < .44) {
          copy.style.maskImage = "none";
          copy.style.webkitMaskImage = "none";
        } else {
          const dissolve = Math.min(1, Math.max(0, (progress - .44) / .42));
          const frontier = (1 - ease(dissolve)) * 100;
          const solidEdge = Math.max(0, frontier - 3.2);
          const mistEdge = Math.min(100, frontier + 1.2);
          const mask = `linear-gradient(90deg,#000 0%,#000 ${solidEdge}%,rgba(0,0,0,.38) ${frontier}%,transparent ${mistEdge}%,transparent 100%)`;
          copy.style.maskImage = mask;
          copy.style.webkitMaskImage = mask;
        }

        target.setTransform(dpr, 0, 0, dpr, 0, 0);
        target.clearRect(0, 0, width, height);
        target.lineCap = "round";

        const collisionProgress = Math.max(0, (progress - .22) / .78);
        if (collisionProgress > 0 && collisionProgress < 1) {
          const rippleX = Math.min(textRight + 20, phoneEdge - 22);
          for (let ring = 0; ring < 3; ring += 1) {
            const radius = Math.max(0, (collisionProgress * 190) - ring * 34);
            if (!radius) continue;
            target.beginPath();
            target.strokeStyle = `rgba(135,196,232,${Math.max(0, .13 - collisionProgress * .11)})`;
            target.lineWidth = 1.4;
            target.ellipse(rippleX, textMiddleY, radius * 1.2, radius * .52, 0, 0, Math.PI * 2);
            target.stroke();
          }
        }

        // Assigning a colour string makes the canvas parse it again, and nearly
        // every particle shares one of three colours, so set it only on change.
        let activeColor = "";
        const fading = (progress > .79 ? .925 : .982) ** step;
        for (const particle of particles) {
          particle.px = particle.x;
          particle.py = particle.y;
          if (progress < particle.hitAt) continue;
          if (particle.vx === 0 && particle.vy === 0) {
            const vertical = (particle.y - textMiddleY) / Math.max(28, bounds.height * .5);
            const impactStrength = 2.2 + Math.random() * 2.8;
            particle.vx = -impactStrength * (.72 + (1 - particle.hitAt) * .65);
            particle.vy = vertical * (1.6 + Math.random() * 2.1) + (Math.random() - .5) * 1.25;
          }
          const turbulence = Math.sin(elapsed * .018 + particle.phase) * .055;
          particle.vx = particle.vx * dragX - .012 * step;
          particle.vy = particle.vy * dragY + (turbulence + .014) * step;
          particle.x += particle.vx * step;
          particle.y += particle.vy * step;
          particle.alpha *= fading;

          if (particle.alpha < .018) continue;
          target.globalAlpha = particle.alpha * Math.max(0, 1 - Math.max(0, progress - .86) / .14);
          if (particle.color !== activeColor) {
            activeColor = particle.color;
            target.strokeStyle = activeColor;
            target.fillStyle = activeColor;
          }
          target.lineWidth = particle.radius * 1.15;
          target.beginPath();
          target.moveTo(particle.px, particle.py);
          target.lineTo(particle.x, particle.y);
          target.stroke();
          target.beginPath();
          target.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
          target.fill();
        }
        target.globalAlpha = 1;

        if (elapsed < total) {
          animationRef.current = requestAnimationFrame(frame);
        } else {
          target.clearRect(0, 0, width, height);
          setFluidComplete(true);
          animationRef.current = null;
        }
      };
      animationRef.current = requestAnimationFrame(frame);
    };

    window.addEventListener(IMPACT_EVENT, handleImpact);
    return () => {
      window.removeEventListener(IMPACT_EVENT, handleImpact);
      window.removeEventListener("resize", schedulePreparation);
      cancelIdle();
      if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className={`heart-note ${fluidActive ? "is-fluid-active" : ""} ${fluidComplete ? "is-fluid-complete" : ""}`}
    >
      <h1 ref={copyRef} className="heart-copy" aria-label="Welcome to my heart. Have fun. — Tian Xing">
        <span className="heart-line" data-fluid-line>Welcome to my heart.</span>
        <span className="heart-line" data-fluid-line>Have fun.</span>
        <span className="heart-signature" data-fluid-line>— Tian Xing</span>
      </h1>
      <canvas ref={canvasRef} className="heart-fluid-canvas" aria-hidden="true" />
    </div>
  );
}
