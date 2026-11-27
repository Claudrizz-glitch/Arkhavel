"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Janela de edição. Fica fora do card (portal) para não ser cortada; avisa antes de descartar o que foi digitado. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const touched = useRef(false);
  const close = () => { if (!touched.current || window.confirm("Fechar sem salvar o que ainda não foi salvo?")) onClose(); };
  const closeRef = useRef(close); closeRef.current = close;
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") closeRef.current(); };
    const overflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => { document.body.style.overflow = overflow; window.removeEventListener("keydown", key); };
  }, []);
  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="mx-auto max-w-3xl rounded-lg border border-gold-600/40 bg-ink-950 p-4 text-left font-sans text-base normal-case tracking-normal text-parch-100" onInput={() => { touched.current = true; }}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-xl">{title}</h2>
          <button type="button" className="btn btn-sm" onClick={close}>✕ Fechar</button>
        </div>
        {children}
      </div>
    </div>, document.body);
}
