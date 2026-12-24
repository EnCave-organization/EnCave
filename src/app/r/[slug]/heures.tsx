"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function Heures({ date, children }: { date?: string; children: ReactNode }) {
  const bloc = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = bloc.current;
    if (!date || !el || !window.matchMedia?.("(max-width: 599px)").matches) return;
    const cadre = el.getBoundingClientRect();
    if (cadre.top >= 0 && cadre.bottom <= window.innerHeight) return;
    el.scrollIntoView({ block: cadre.height > window.innerHeight ? "start" : "nearest",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [date]);
  return <div ref={bloc} className="mod-times">{children}</div>;
}
