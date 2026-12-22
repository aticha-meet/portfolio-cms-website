export type Pose = "hang" | "climb" | "sit" | "trophy" | "wave";
export type Point = { x: number; y: number; size: number };
export type Perch = Point & { pose: Pose; key: string };

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

// Positions are the centre of the sprite in viewport coordinates.
export function heroPosition(rect: DOMRect, step: number): Perch {
  const narrow = innerWidth <= 1050;
  // Keep the hanging monkey clear of the face in tall portraits.
  const size = Math.min(rect.height, rect.width * 0.84) *
    (innerWidth <= 760 ? 0.49 : narrow ? 0.51 : 0.59);
  const x = [
    rect.width * (narrow ? 0.88 : 0.9),
    rect.width * (narrow ? 0.88 : 0.91),
    rect.width * 0.2,
    -rect.width * 0.025,
  ][step];
  const y = rect.height * [-0.03, 0.38, -0.03, 0.28][step];
  return {
    key: "hero" + step,
    pose: "hang",
    x: Math.min(
      rect.left + x + size * 0.25,
      document.documentElement.clientWidth - size * 0.31,
    ),
    y: rect.top + y + size / 2,
    size,
  };
}

function sectionPerches(node: HTMLElement, mobile: boolean): Perch[] {
  const kind = node.dataset.perch;
  const r = node.getBoundingClientRect();
  if (!r.height) return [];
  const size = mobile ? 58 : innerWidth <= 1050 ? 66 : 80;
  switch (kind) {
    case "experience": {
      const height = mobile ? 53 : innerWidth <= 1050 ? 62 : 82;
      const offset = clamp(
        innerHeight * 0.42 - r.top,
        height / 2,
        Math.max(height / 2, r.height - height / 2),
      );
      return [
        {
          key: kind,
          pose: "climb",
          size: height,
          x: r.left - height * 0.28,
          y: r.top + offset,
        },
      ];
    }
    case "projects":
    case "activities": {
      const cards = Array.from(node.children);
      if (!cards.length) return [];
      // On phones each card starts its own row, so the monkey follows the list.
      const targets = mobile
        ? cards
        : [
            cards[
              kind === "projects" && innerWidth > 1050
                ? 0
                : Math.min(1, cards.length - 1)
            ],
          ];
      return targets.map((card, i) => {
        const box = card.getBoundingClientRect();
        return {
          key: kind + i,
          pose: kind === "projects" ? "sit" : "trophy",
          size,
          x: box.left + box.width * (mobile ? 0.78 : 0.8),
          y: box.top - size * 0.27,
        };
      });
    }
    case "photo":
      if (
        !mobile &&
        node.closest("section")?.querySelector('[data-perch="about"]')
      )
        return [];
      return [
        { key: kind, pose: "hang", size: 100, x: r.right - 12, y: r.top + 46 },
      ];
    case "about": {
      const height = mobile ? 78 : 100;
      return [
        {
          key: kind,
          pose: "hang",
          size: height,
          x: r.right - (mobile ? 7 : 0),
          y: r.top + height * 0.46,
        },
      ];
    }
    case "contact":
      return [
        {
          key: kind,
          pose: "wave",
          size,
          x: r.left + r.width * (mobile ? 0.55 : 0.67),
          y: r.top - size * 0.27,
        },
      ];
    default:
      return [];
  }
}

export function findPerch(root: HTMLElement, hero: Perch): Perch {
  if (scrollY < 2) return hero;
  const mobile = innerWidth <= 760;
  const head =
    root.previousElementSibling?.getBoundingClientRect().bottom ?? 80;
  const focus = clamp(innerHeight * 0.45, head + 120, 410);
  const perches = Array.from(root.querySelectorAll<HTMLElement>("[data-perch]"))
    .flatMap((node) => sectionPerches(node, mobile))
    .sort((a, b) => a.y - b.y);
  const bottom =
    scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  let current = hero;
  for (const point of perches) {
    // Leave the outgoing perch before the sticky navigation hides the jump.
    const above = current.y - current.size * 0.35 < head + 32;
    if (
      bottom ||
      point.y <= focus ||
      (above && point.y < innerHeight - point.size * 0.45)
    )
      current = point;
  }
  return current;
}
