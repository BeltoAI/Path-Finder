"use client";
export function ScanTicker({ active }:{ active:boolean }) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-white/10 bg-white/5 h-10">
      <div className="absolute inset-0 text-xs px-3 flex items-center gap-6 text-white/75">
        <span>{active?"Scanning Wikipedia…":"Idle"}</span>
        {active && <>
          <span>OpenAlex</span><span>Khan Academy</span><span>OpenStax</span>
          <span>MIT OCW</span><span>arXiv</span><span>Yale OYC</span><span>Britannica</span>
        </>}
      </div>
      {active && (
        <div className="absolute inset-0">
          <div className="absolute -inset-x-1 inset-y-0 opacity-40"
               style={{ backgroundImage:"linear-gradient(120deg, transparent 0%, rgba(255,255,255,.25) 50%, transparent 100%)",
                        transform:"translateX(-100%)",
                        animation:"scan 1.2s linear infinite" }} />
        </div>
      )}
      <style jsx>{`@keyframes scan{to{transform:translateX(100%);}}`}</style>
    </div>
  );
}
