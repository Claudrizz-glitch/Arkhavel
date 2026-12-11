"use client";
import { useEffect, useState, type ReactNode } from "react";

/** Barra de busca e filtros: fica no lugar normal, mas ao descer a página prende logo abaixo da barra do site. */
export function StickyBar({ children }: { children: ReactNode }) {
  const [top, setTop] = useState(60);
  useEffect(() => {
    const site = document.getElementById("site-header"); if (!site) return;
    const measure = () => setTop(site.offsetHeight);
    measure(); const ro = new ResizeObserver(measure); ro.observe(site);
    return () => ro.disconnect();
  }, []);
  return <div className="sticky z-30 -mx-2 mb-4 border-b border-ink-700 bg-ink-900/95 px-2 pb-1 pt-2 backdrop-blur" style={{ top }}>{children}</div>;
}
