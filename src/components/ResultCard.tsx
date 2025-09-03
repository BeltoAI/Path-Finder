"use client";
import { useEffect, useState } from "react";

export type Level="Beginner"|"Intermediate"|"Advanced";
export type Source="Wikipedia"|"OpenAlex"|"Open Library"|"MIT OCW"|"arXiv"|"OpenStax"|"Khan Academy"|"Britannica"|"Yale OYC";
export type Resource = { title:string; url:string; source:Source; snippet?:string; year?:number; authors?:string; citedBy?:number; level:Level; reason?:string; score?:number; image?:string; };

function badgeForSource(src: Source){
  if (src==="OpenAlex"||src==="arXiv") return "Peer-reviewed / Preprint";
  if (src==="MIT OCW"||src==="Yale OYC") return "University";
  if (src==="Open Library"||src==="OpenStax") return "Textbook";
  if (src==="Khan Academy") return "Lesson/Video";
  return "Reference";
}
function Favicon({ url }:{ url:string }) {
  try { const u=new URL(url); const src=`https://www.google.com/s2/favicons?domain=${u.hostname}&sz=64`; return <img src={src} alt="" className="w-4 h-4 rounded-sm" />; } catch { return <div className="w-4 h-4 rounded-sm bg-white/20" />; }
}

export function ResultCard({ r, picked, onToggle }:{ r:Resource; picked:boolean; onToggle:()=>void }){
  const [open, setOpen] = useState(false);
  const [summ, setSumm] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"summary"|"qa">("summary");
  const [question, setQuestion] = useState("");
  const [answers, setAnswers] = useState<string[]>([]);

  let host=""; try{ host=new URL(r.url).hostname.replace(/^www\./,""); }catch{}

  useEffect(()=>{
    if(open && !summ){
      (async ()=>{
        setBusy(true);
        try{
          const data = await fetch("/api/summarize",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url:r.url, title:r.title})}).then(r=>r.json());
          if(data?.ok) setSumm(data.summary);
        } finally { setBusy(false); }
      })();
    }
  }, [open]); // eslint-disable-line

  const ask = async ()=>{
    const q = question.trim(); if(!q) return;
    setBusy(true);
    try{
      const data = await fetch("/api/ask",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url:r.url, title:r.title, question:q, summary:summ})}).then(r=>r.json());
      if(data?.ok) setAnswers(prev => [`Q: ${q}\n${data.answer}`, ...prev]);
      setQuestion(""); setTab("qa");
    } finally { setBusy(false); }
  };

  return (
    <>
      <div className="rounded-2xl p-5 border border-white/12 bg-white/5 backdrop-blur">
        <div className="flex gap-4">
          {r.image && <img src={r.image} alt="" className="w-28 h-20 object-cover rounded-xl border border-white/15 hidden sm:block" />}
          <div className="grow">
            <div className="text-xs text-white/75">{host} • {r.source}</div>
            <div className="text-lg leading-snug mt-0.5">{r.title}</div>
            {r.authors && <div className="text-xs text-white/75 mt-1">{r.authors}</div>}
            {r.snippet && <div className="text-sm text-white/85 mt-1">{r.snippet}</div>}
            <div className="text-xs text-white/75 mt-1 flex flex-wrap gap-2">
              {typeof r.year==="number" && <span>{r.year}</span>}
              {typeof r.citedBy==="number" && <span>cited {r.citedBy}</span>}
              <span>{r.level}</span>
              <span className="px-2 py-0.5 rounded-full border border-white/15 bg-white/10">{badgeForSource(r.source)}</span>
            </div>
            <div className="flex gap-2 mt-3 flex-wrap">
              <a className="rounded-xl px-4 py-2 border border-white/15 bg-white/10 hover:bg-white/20 transition" target="_blank" rel="noreferrer" href={r.url}>Open</a>
              <button className="rounded-xl px-4 py-2 border border-white/15 bg-white/10 hover:bg-white/20 transition" onClick={onToggle}>{picked? "Remove":"Add to report"}</button>
              <button className="rounded-xl px-4 py-2 border border-white/15 bg-white/10 hover:bg-white/20 transition" onClick={()=>setOpen(true)}>Details</button>
            </div>
          </div>
          <div className="hidden sm:flex items-start"><Favicon url={r.url} /></div>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-[200]" aria-modal onClick={()=>setOpen(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="absolute top-0 right-0 h-full w-full sm:w-[40rem] bg-[#0b0c10]/95 border-l border-white/15 shadow-2xl p-5 animate-slidein" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div className="text-sm uppercase text-white/75">Source Details</div>
              <button className="rounded-lg px-3 py-1 border border-white/15 bg-white/10 hover:bg-white/20" onClick={()=>setOpen(false)}>Close</button>
            </div>
            <div className="mt-2 text-lg leading-snug">{r.title}</div>
            <a className="text-xs underline opacity-80" href={r.url} target="_blank" rel="noreferrer">{r.url}</a>

            <div className="mt-4 flex gap-2">
              <button onClick={()=>setTab("summary")} className={`px-3 py-1.5 rounded-lg border ${tab==="summary"?"bg-white/20":"bg-white/10"} border-white/15 transition`}>Summary</button>
              <button onClick={()=>setTab("qa")} className={`px-3 py-1.5 rounded-lg border ${tab==="qa"?"bg-white/20":"bg-white/10"} border-white/15 transition`}>Q&A</button>
            </div>

            {tab==="summary" ? (
              <div className="mt-3 rounded-xl border border-white/15 bg-white/5 p-4 h-[58vh] overflow-auto">
                {!summ && busy && (
                  <div className="flex items-center gap-3 text-sm opacity-80">
                    <div className="loader" /> Summarizing…
                  </div>
                )}
                <div className="prose prose-invert max-w-none text-sm [&_ul]:list-disc [&_ul]:pl-5 whitespace-pre-wrap">
                  {summ || (busy? "" : "No summary yet.")}
                </div>
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                <div className="rounded-xl border border-white/15 bg-white/5 p-3 flex gap-2">
                  <input
                    value={question}
                    onChange={e=>setQuestion(e.target.value)}
                    onKeyDown={e=>e.key==="Enter"?ask():null}
                    placeholder="Ask about this source…"
                    className="w-full rounded-xl px-3 py-2 bg-white/10 border border-white/15 outline-none"
                  />
                  <button className="rounded-xl px-3 py-2 border border-white/15 bg-white/10 hover:bg-white/20 transition" onClick={ask} disabled={busy}>{busy?"…":"Ask"}</button>
                </div>
                <div className="rounded-xl border border-white/15 bg-white/5 p-3 h-[50vh] overflow-auto space-y-3">
                  {answers.length===0 && <div className="text-sm opacity-70">Ask a question to see answers here.</div>}
                  {answers.map((a,i)=>(
                    <div key={i} className="rounded-lg border border-white/10 bg-white/5 p-3 text-sm whitespace-pre-wrap">{a}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <style jsx>{`
            .animate-slidein { animation: slideIn .18s ease-out; }
            @keyframes slideIn { from { transform: translateX(20px); opacity: .0 } to { transform: translateX(0); opacity: 1 } }
            .loader { width: 14px; height: 14px; border-radius: 50%; border: 2px solid rgba(255,255,255,.25); border-top-color: white; animation: spin .7s linear infinite; }
            @keyframes spin { to { transform: rotate(360deg); } }
          `}</style>
        </div>
      )}
    </>
  );
}
