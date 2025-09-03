"use client";
import { ReactNode } from "react";
import { motion } from "framer-motion";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-6">
      {/* Browser Chrome */}
      <div className="rounded-3xl glass bordered window overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-2 border-b border-white/10 bg-white/5">
          <div className="flex gap-2">
            <span className="h-3 w-3 rounded-full bg-red-400/90"></span>
            <span className="h-3 w-3 rounded-full bg-yellow-400/90"></span>
            <span className="h-3 w-3 rounded-full bg-green-400/90"></span>
          </div>
          <div className="ml-4 flex-1 address-bar">
            <span className="opacity-70">path-finder://</span>
            <span className="opacity-90">educational-search</span>
          </div>
          <div className="hidden md:flex items-center gap-2 text-xs opacity-80">
            <span>🔒</span><span>Secure</span>
          </div>
        </div>
        <div className="p-5 md:p-7">{children}</div>
      </div>

      {/* Floating Prompt (top-right) */}
      <motion.div
        className="fixed right-4 top-4 z-50"
        initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center gap-2 glass bordered rounded-2xl pl-3 pr-2 py-2 shadow-lg max-w-[560px]">
          <div className="badge">Prompt</div>
          <input id="pf-prompt" placeholder="Ask for a report…"
            className="flex-1 bg-transparent outline-none text-sm placeholder:opacity-60" />
          <button id="pf-run" className="btn btn-primary">Run</button>
        </div>
      </motion.div>
    </div>
  );
}
