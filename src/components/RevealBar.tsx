"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** Cabeçalho da página (título, definição e filtros): rola junto com a página, mas depois de passar fica escondido
 *  e volta, preso embaixo da barra do site, assim que o usuário sobe um pouco. */
export function RevealBar({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(60);
  const [hide, setHide] = useState(false);
  useEffect(() => {
    const site = document.getElementById("site-header");
    const measure = () => setTop(site?.offsetHeight ?? 0);
    measure();
    const ro = site ? new ResizeObserver(measure) : null; if (site) ro?.observe(site);
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY, dy = y - last; last = y;
      const stuck = (outer.current?.getBoundingClientRect().top ?? 1) <= (site?.offsetHeight ?? 0) + 1;
      if (!stuck || y <= 0 || dy < -4) setHide(false); else if (dy > 4) setHide(true);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); ro?.disconnect(); };
  }, []);
  return (
    <div ref={outer} className="sticky z-30" style={{ top }}>
      <div className={`border-b border-ink-700 bg-ink-900/95 pt-1 backdrop-blur transition-transform duration-200 ${hide ? "pointer-events-none -translate-y-full" : ""}`}>{children}</div>
    </div>
  );
}
