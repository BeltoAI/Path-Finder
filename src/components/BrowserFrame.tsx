"use client";
import { ReactNode } from "react";

export function BrowserFrame({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl overflow-hidden border border-white/10 bg-white/5 backdrop-blur">
      <div className="flex items-center gap-2 px-4 py-2 border-b border-white/10 bg-white/5">
        <div className="flex gap-2">
          <span className="h-3 w-3 rounded-full bg-red-400/80"></span>
          <span className="h-3 w-3 rounded-full bg-yellow-400/80"></span>
          <span className="h-3 w-3 rounded-full bg-green-400/80"></span>
        </div>
        <div className="ml-4 flex-1 text-xs md:text-sm truncate opacity-90">
          path-finder://educational-search
        </div>
        <div className="hidden md:flex items-center gap-1 text-xs opacity-70">
          <span>🔒</span>
          <span>Secure</span>
        </div>
      </div>
      <div className="p-4 md:p-6">{children}</div>
    </div>
  );
}
