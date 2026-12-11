"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** Barra de busca e filtros/links: fica no lugar normal, mas ao descer a página prende logo abaixo da barra do site.
 *  Publica em --sticky-offset a altura somada das duas barras, para as âncoras (#tópico) pararem logo abaixo delas. */
export function StickyBar({ children }: { children: ReactNode }) {
  const [top, setTop] = useState(60);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const site = document.getElementById("site-header"); if (!site || !ref.current) return;
    const bar = ref.current;
    const measure = () => { setTop(site.offsetHeight); document.documentElement.style.setProperty("--sticky-offset", `${site.offsetHeight + bar.offsetHeight}px`); };
    measure(); const ro = new ResizeObserver(measure); ro.observe(site); ro.observe(bar);
    return () => { ro.disconnect(); document.documentElement.style.removeProperty("--sticky-offset"); };
  }, []);
  return <div ref={ref} className="sticky z-30 -mx-2 mb-4 border-b border-ink-700 bg-ink-900/95 px-2 pb-1 pt-2 backdrop-blur" style={{ top }}>{children}</div>;
}
