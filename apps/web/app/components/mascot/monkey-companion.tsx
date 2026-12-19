"use client";
import { useEffect, useRef } from "react";
import { findPerch, heroPosition, type Point } from "./perches";
import "./mascot.css";

type Jump = { from: Point; start: number; duration: number };

function inFlight(
  { from, start, duration }: Jump,
  to: Point,
  time: number,
): Point {
  const t = Math.min(1, (time - start) / duration);
  const ease = t * t * (3 - 2 * t);
  const arc = 4 * t * (1 - t);
  const lift = Math.max(
    0,
    Math.min(105, innerHeight * 0.12, Math.min(from.y, to.y) - 116),
  );
  return {
    x: from.x + (to.x - from.x) * ease,
    y: from.y + (to.y - from.y) * ease - lift * arc,
    size: from.size + (to.size - from.size) * ease,
  };
}

export function MonkeyCompanion({ en }: { en: boolean }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const sprite = ref.current!;
    const portrait = sprite.parentElement!;
    const main = portrait.closest("main")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    // Warm the sprite cache without competing with the initial portrait.
    if (!reduced.matches) {
      for (const src of ["/climb.png", "/perches.webp"]) {
        const image = new Image();
        image.fetchPriority = "low";
        image.src = src;
      }
    }
    let frame = 0,
      step = 0,
      key = "",
      last: Point | undefined,
      jump: Jump | undefined;
    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function draw(now: number) {
      frame = 0;
      const box = portrait.getBoundingClientRect();
      const hero = heroPosition(box, step);
      const target = reduced.matches ? hero : findPerch(main, hero);
      const onHero = target === hero;
      if (!onHero) step = 0;
      if (key !== target.key) {
        if (last && !reduced.matches) {
          const distance = Math.hypot(target.x - last.x, target.y - last.y);
          jump = {
            from: last,
            start: now,
            duration: Math.min(620, 320 + distance * 0.3),
          };
        }
        key = target.key;
        sprite.dataset.perchKey = key;
      }
      if (jump && (reduced.matches || now - jump.start >= jump.duration))
        jump = undefined;
      const position = jump ? inFlight(jump, target, now) : target;
      const pose = jump ? "climb" : target.pose;
      if (sprite.dataset.pose !== pose) sprite.dataset.pose = pose;
      if (sprite.disabled === onHero) sprite.disabled = !onHero;
      const x = Math.round(position.x - box.left);
      const y = Math.round(position.y - box.top);
      sprite.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${position.size / 100})`;
      last = position;
      if (jump) schedule();
    }
    function move() {
      step = (step + 1) % 4;
      schedule();
    }
    function reset() {
      key = "";
      last = undefined;
      jump = undefined;
      schedule();
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(main);
    observer.observe(portrait);
    sprite.addEventListener("click", move);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", reset);
    reduced.addEventListener("change", reset);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      sprite.removeEventListener("click", move);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", reset);
      reduced.removeEventListener("change", reset);
    };
  }, []);
  return (
    <button
      ref={ref}
      type="button"
      className="companion"
      aria-label={en ? "Move orangutan" : "ให้น้องลิงปีน"}
      data-pose="hang"
    >
      <span />
    </button>
  );
}
