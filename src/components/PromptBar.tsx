"use client";
import { useEffect, useRef } from "react";
import { motion } from "framer-motion";

export function PromptBar({
  value, setValue, onSubmit, busy
}: {
  value: string; setValue: (v:string)=>void; onSubmit: ()=>void; busy: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!busy) ref.current?.focus(); }, [busy]);

  return (
    <motion.div
      className="fixed right-4 top-4 z-50"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 backdrop-blur pl-3 pr-2 py-2 shadow-lg max-w-[480px]">
        <div className="text-xs px-2 py-1 rounded-full border border-white/10 bg-white/10">Prompt</div>
        <input
          ref={ref}
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => e.key === "Enter" ? onSubmit() : null}
          placeholder="Ask for a report…"
          className="flex-1 bg-transparent outline-none text-sm placeholder:opacity-60"
        />
        <button
          onClick={onSubmit}
          disabled={busy || !value.trim()}
          className="px-3 py-1.5 rounded-xl border border-white/15 bg-white/10 hover:bg-white/20 disabled:opacity-50"
        >
          {busy ? "Searching…" : "Run"}
        </button>
      </div>
    </motion.div>
  );
}
