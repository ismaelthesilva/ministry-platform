"use client";
import { useEffect, useRef, useState } from "react";
import type { GenreId } from "@/features/bible";

export interface JumpItem {
  id: GenreId;
  label: string;
}

/**
 * Sticky chip bar that jumps between genre sections and follows the reader's
 * scroll position. Plain anchors, so it still works without JavaScript.
 */
export function GenreJump({
  items,
  label,
}: {
  items: JumpItem[];
  label: string;
}) {
  const [active, setActive] = useState<GenreId | null>(null);
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    const sections = items
      .map((i) => document.getElementById(`genre-${i.id}`))
      .filter((el): el is HTMLElement => !!el);
    // A section is "current" while it crosses the band just under the sticky
    // bar. If several do, the topmost (first in canon order) wins.
    const visible = new Set<GenreId>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = e.target.id.replace("genre-", "") as GenreId;
          if (e.isIntersecting) visible.add(id);
          else visible.delete(id);
        }
        const first = items.find((i) => visible.has(i.id));
        if (first) setActive(first.id);
      },
      { rootMargin: "-72px 0px -70% 0px" }
    );
    sections.forEach((s) => io.observe(s));

    // The last section can never scroll up into the band: at the very bottom
    // of the page, it is the current one.
    const last = items[items.length - 1];
    const onScroll = () => {
      const atEnd =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4;
      if (atEnd && last) setActive(last.id);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [items]);

  // Keep the active chip visible inside the horizontally scrolling bar.
  useEffect(() => {
    const el = bar.current?.querySelector<HTMLElement>('[aria-current="true"]');
    const box = bar.current;
    if (!el || !box) return;
    box.scrollTo({
      left: el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2,
      behavior: "smooth",
    });
  }, [active]);

  return (
    <nav ref={bar} className="veni-genrebar" aria-label={label}>
      {items.map((i) => (
        <a
          key={i.id}
          href={`#genre-${i.id}`}
          aria-current={active === i.id ? "true" : undefined}
          style={
            {
              "--g": `var(--v-g-${i.id})`,
              "--gt": `var(--v-g-${i.id}-tint)`,
              "--gi": `var(--v-g-${i.id}-ink)`,
            } as React.CSSProperties
          }
        >
          <span className="veni-genrebar-dot" aria-hidden />
          {i.label}
        </a>
      ))}
    </nav>
  );
}
