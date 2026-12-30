"use client";

import { useEffect, useRef, useState } from "react";

export function SignalWave() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(true);
  const phase = useRef(0);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      let stopped = motion.matches;
      try { stopped ||= localStorage.getItem("a3-wave") === "paused"; } catch {}
      setPaused(stopped);
    };
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext("2d");
    if (!element || !ctx) return;
    let width = 0, height = 0, frame = 0, last = 0;
    let visible = false;
    let ink: CanvasGradient;

    function draw() {
      if (!ctx || !width || !height) return;
      const t = phase.current;
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      const strands = height < 160 ? 29 : 43;
      // Each strand travels through the same wave with a different phase and twist.
      const y = (x: number, depth: number) => height * (
        .53 + .205 * Math.cos(x * 7.45 - t + depth * .88)
        + .072 * Math.sin(x * 12.4 + t * .71 + depth * .55)
        + depth * .135 * Math.sin(x * 5.1 - t * .43 + .6)
      );
      const steps = Math.ceil(width / 4);
      for (let i = 0; i < strands; i++) {
        const depth = 2 * i / (strands - 1) - 1;
        ctx.globalAlpha = .42 + .21 * Math.cos(depth * 4 + t) + (i % 7 === 0 ? .26 : 0);
        ctx.lineWidth = i % 7 === 0 ? 1.2 : .72;
        ctx.beginPath();
        for (let k = 0; k <= steps; k++) {
          const x = k / steps;
          ctx.lineTo(x * width, y(x, depth));
        }
        ctx.stroke();
      }
      // Sparse highlights follow the curves, with a gentle fade at each edge.
      for (let i = 0; i < 13; i++) {
        const x = (i * .618 + t * (.072 + (i % 4) * .012)) % 1;
        const cy = y(x, Math.sin(i * 7));
        ctx.globalAlpha = .92 * Math.sin(Math.PI * x);
        ctx.beginPath();
        ctx.arc(x * width, cy, i % 3 === 0 ? 1.9 : 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function resize() {
      if (!element || !ctx) return;
      width = element.clientWidth;
      height = element.clientHeight;
      const scale = Math.min(devicePixelRatio || 1, 2);
      element.width = Math.round(width * scale);
      element.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ink = ctx.createLinearGradient(0, 0, width, 0);
      ink.addColorStop(0, "#8961f5");
      ink.addColorStop(.32, "#c4aaff");
      ink.addColorStop(.65, "#91c2ff");
      ink.addColorStop(1, "#70f5dc");
      draw();
    }
    function tick(now: number) {
      if (now - last >= 32) {
        if (last) phase.current += Math.min(now - last, 66) * .00068;
        last = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    }
    function schedule() {
      cancelAnimationFrame(frame);
      last = 0;
      if (!paused && visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    const bounds = new ResizeObserver(resize);
    bounds.observe(element);
    observer.observe(element);
    document.addEventListener("visibilitychange", schedule);
    resize();
    return () => {
      cancelAnimationFrame(frame);
      bounds.disconnect();
      observer.disconnect();
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [paused]);

  return <>
    <canvas ref={canvas} aria-hidden="true" />
    <button type="button" className="motion" data-paused={paused}
      aria-label={paused ? "Play wave animation" : "Pause wave animation"}
      onClick={() => {
        try { localStorage.setItem("a3-wave", paused ? "playing" : "paused"); } catch {}
        setPaused(!paused);
      }}>
      <span aria-hidden="true" />
    </button>
  </>;
}
