"use client";
import { useEffect, useState } from "react";

export function CommandPalette({ onAction }: { onAction: (cmd: string) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const meta = e.ctrlKey || e.metaKey;
      if (meta && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen(o=>!o); }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  const select = (cmd: string) => { onAction(cmd); setOpen(false); setQ(""); };

  if (!open) return null;
  const items = [
    { id:"search", label:"Run search" },
    { id:"sort:relevance", label:"Sort by relevance" },
    { id:"sort:citations", label:"Sort by citations" },
    { id:"sort:newest", label:"Sort by newest" },
    { id:"export:md", label:"Export report (Markdown)" },
    { id:"export:bib", label:"Export citations (BibTeX)" },
    { id:"export:ris", label:"Export citations (RIS)" },
    { id:"copylink", label:"Copy share link" },
  ].filter(x => x.label.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm p-4">
      <div className="mx-auto max-w-xl rounded-2xl border border-white/15 bg-white/10">
        <div className="border-b border-white/10 px-4 py-3">
          <input value={q} onChange={e=>setQ(e.target.value)} autoFocus
            placeholder="Type a command…  (e.g., sort newest)"
            className="w-full bg-transparent outline-none" />
        </div>
        <div className="max-h-72 overflow-auto">
          {items.map(it=>(
            <button key={it.id} onClick={()=>select(it.id)}
              className="w-full text-left px-4 py-3 hover:bg-white/10 border-b border-white/5 last:border-0">
              {it.label}
            </button>
          ))}
        </div>
        <div className="px-4 py-2 text-xs opacity-70">Shortcut: ⌘/Ctrl + K</div>
      </div>
    </div>
  );
}
