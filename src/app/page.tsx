"use client";
import { useEffect, useMemo, useState } from "react";
import { ResultCard, type Resource } from "@/components/ResultCard";
import { SkeletonResult } from "@/components/SkeletonResult";
import { CommandPalette } from "@/components/CommandPalette";
import { TopProgress } from "@/components/TopProgress";
import { ScanTicker } from "@/components/ScanTicker";
import { exportReportPDF } from "@/components/ExportPDF";

type Level="Beginner"|"Intermediate"|"Advanced";
type Source="Wikipedia"|"OpenAlex"|"Open Library"|"MIT OCW"|"arXiv"|"OpenStax"|"Khan Academy"|"Britannica"|"Yale OYC";
type Grouped={ overview:Resource[]; courses:Resource[]; books:Resource[]; papers:Resource[]; top:Resource[]; total:number; };
type SearchResponse={ ok:boolean; topic:string; brief?:string; focusTerms:string[]; citations:{n:number;title:string;url:string}[]; knowledge?:{title:string;url:string;summary:string}|null; counts:Record<string,number>; grouped:Grouped; };

const EXAMPLES = ["industrial revolution overview","time series forecasting with transformers","python for beginners hands-on","roman empire economy trade routes"];

function slugify(s:string){ return encodeURIComponent(s.toLowerCase().trim().replace(/\s+/g,"-")); }

export default function Page(){
  const [q,setQ]=useState("");
  const [busy,setBusy]=useState(false);
  const [res,setRes]=useState<SearchResponse|null>(null);
  const [chosen,setChosen]=useState<Record<string,Resource>>({});
  const [filters,setFilters]=useState<{level:Level|"All"; source:Source|"All"; sort:"relevance"|"citations"|"newest"}>({level:"All", source:"All", sort:"relevance"});
  const [overviewStream,setOverviewStream]=useState<string>("");

  // load from ?q=
  useEffect(()=>{ const u=new URL(window.location.href); const p=u.searchParams.get("q"); if(p){ setQ(p); run(p); } },[]);

  const run = async (topic:string)=>{
    const t=topic.trim(); if(!t) return;
    const u=new URL(window.location.href); u.searchParams.set("q",t); history.replaceState(null,"",u.toString());
    setBusy(true); setChosen({}); setRes(null); setOverviewStream("");
    try{
      const r:SearchResponse = await fetch("/api/search",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({q:t})}).then(r=>r.json());
      setRes(r);
      const full = r.brief || "";
      if(full){
        let i=0; const id=setInterval(()=>{ i += Math.max(2, Math.floor(full.length/110)); setOverviewStream(full.slice(0,i)); if(i>=full.length){ clearInterval(id); }}, 14);
      }
    } finally { setBusy(false); }
  };

  // derived
  const listRaw = useMemo(()=> res? res.grouped.top : [], [res]);
  const list = useMemo(()=>{
    let out = listRaw.slice();
    if(filters.level!=="All") out = out.filter(r=>r.level===filters.level);
    if(filters.source!=="All") out = out.filter(r=>r.source===filters.source);
    if(filters.sort==="citations") out = out.sort((a,b)=>(b.citedBy??0)-(a.citedBy??0));
    else if(filters.sort==="newest") out = out.sort((a,b)=>(b.year??0)-(a.year??0));
    else out = out.sort((a,b)=>(b.score??0)-(a.score??0));
    return out;
  },[listRaw,filters]);
  const picked = useMemo(()=> Object.values(chosen), [chosen]);
  const toggle = (r:Resource)=> setChosen(p=>{ const k=r.url; const c={...p}; if(c[k]) delete c[k]; else c[k]=r; return c; });

  const report = useMemo(()=>{
    const topic=res?.topic||q||"Untitled";
    const base=listRaw.length? listRaw : list;
    const map = new Map(base.map((r,i)=>[r.url, i+1]));
    const items = (picked.length?picked:list).slice(0,20);
    const L:string[]=[];
    L.push(`# Path Finder — AI Study Report`);
    L.push(`Topic: ${topic}`);
    L.push(`Generated: ${new Date().toISOString()}`);
    if(res?.focusTerms?.length) L.push(`Focus terms: ${res.focusTerms.join(", ")}`);
    if(res?.brief){ L.push(`\n## Overview\n${res.brief}`); }
    L.push(`\n## Curated Resources`);
    items.forEach((r,i)=>{ const meta=[r.source, typeof r.year==="number"?`• ${r.year}`:null, typeof r.citedBy==="number"?`• cited ${r.citedBy}`:null, r.level?`• ${r.level}`:null].filter(Boolean).join(" "); const n = map.get(r.url); L.push(`${i+1}. ${r.title} (${meta})${n?` [${n}]`:""}\n   ${r.url}`); if(r.snippet) L.push(`   Note: ${r.snippet}`); if(r.reason) L.push(`   Why: ${r.reason}`); });
    if(res?.citations?.length){ L.push(`\n## References`); res.citations.forEach(c=>L.push(`[${c.n}] ${c.title}\n    ${c.url}`)); }
    L.push(`\nDisclaimer: Verify facts and cite properly.`);
    return L.join("\n");
  },[res,q,picked,list,listRaw]);

  const exportPDF = async ()=>{
    const topic=res?.topic||q||"Untitled";
    const items=(picked.length?picked:list).slice(0,20);
    await exportReportPDF(topic, res?.brief, res?.focusTerms||[], items, res?.citations||[]);
  };

  return (
    <main className="max-w-6xl mx-auto px-4 py-12">
      <TopProgress active={busy}/>
      <CommandPalette onAction={(cmd)=>{ if(cmd==="search") run(q); if(cmd==="export:md") {/* noop removed */} }} />

      {/* HERO */}
      {!res && !busy && (
        <section className="text-center">
          <div className="text-6xl font-semibold">Path Finder</div>
          <div className="mt-2 text-white/80">AI educational search — overview + high-signal sources</div>
          <div className="mt-8 mx-auto max-w-3xl flex items-center gap-2 bg-white/10 border border-white/15 rounded-full pl-4 pr-2 py-2">
            <input id="main-search" value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>e.key==="Enter"?run(q):null}
              className="w-full rounded-full px-5 py-4 bg-transparent border-none outline-none"
              placeholder='Ask for a report (e.g., "industrial revolution overview")' />
            <button className="rounded-xl px-4 py-2 border border-white/15 bg-white/10 hover:bg-white/20 transition" onClick={()=>run(q)}>Search</button>
          </div>
          <div className="flex flex-wrap gap-2 mt-4 justify-center">
            {EXAMPLES.map(s=> <button key={s} className="text-sm px-3 py-1.5 rounded-full border border-white/15 bg-white/10 hover:bg-white/20 transition" onClick={()=>{setQ(s); run(s);}}>{s}</button>)}
          </div>
        </section>
      )}

      {/* STICKY SEARCH BAR — ONLY Search + Export PDF */}
      {(res || busy) && (
        <div className="sticky top-0 z-40 backdrop-blur border-b border-white/10 bg-black/20 -mx-4 px-4 py-3 mb-6">
          <div className="max-w-6xl mx-auto flex gap-2 items-center">
            <input id="main-search" value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>e.key==="Enter"?run(q):null}
              className="w-full rounded-full px-5 py-3 bg-white/10 border border-white/15 outline-none"
              placeholder="Refine your query…" />
            <button className="rounded-xl px-4 py-2 border border-white/15 bg-white/10 hover:bg-white/20 transition" onClick={()=>run(q)} disabled={busy}>{busy? "Searching…" : "Search"}</button>
            <button className="rounded-xl px-4 py-2 border border-white/15 bg-white/10 hover:bg-white/20 transition" onClick={exportPDF} disabled={!res || busy}>Export PDF</button>
          </div>
        </div>
      )}

      {/* Scan ticker */}
      {(res || busy) && <div className="max-w-6xl mx-auto -mt-4 mb-4"><div className="mt-2"><div className="relative"><ScanTicker active={!!busy} /></div></div></div>}

      {/* RESULTS */}
      {busy && <section className="space-y-3">{Array.from({length:8}).map((_,i)=><SkeletonResult key={i}/>)}</section>}

      {res && !busy && (
        <section className="grid md:grid-cols-3 gap-6">
          {/* LEFT: overview + filters */}
          <div className="md:col-span-1 space-y-4">
            <div className="rounded-2xl p-5 border border-white/12 bg-white/5 backdrop-blur">
              <div className="text-sm uppercase text-white/75 mb-2">AI Overview</div>
              <pre className="whitespace-pre-wrap text-sm">{overviewStream || "No overview."}</pre>
              <div className="text-xs opacity-70 mt-2">Found {res.counts.total} • Overview {res.counts.overview} • Courses {res.counts.courses} • Books {res.counts.books} • Papers {res.counts.papers}</div>
            </div>
            <div className="rounded-2xl p-5 border border-white/12 bg-white/5 backdrop-blur">
              <div className="text-sm uppercase text-white/75 mb-2">Filters</div>
              <div className="flex flex-wrap gap-2">
                <select className="rounded-xl px-4 py-2 bg-white/10 border border-white/15" value={filters.level} onChange={e=>setFilters(f=>({ ...f, level: e.target.value as any }))}>
                  <option>All</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option>
                </select>
                <select className="rounded-xl px-4 py-2 bg-white/10 border border-white/15" value={filters.source} onChange={e=>setFilters(f=>({ ...f, source: e.target.value as any }))}>
                  <option>All</option><option>Wikipedia</option><option>Open Library</option><option>OpenStax</option><option>MIT OCW</option><option>OpenAlex</option><option>arXiv</option><option>Khan Academy</option><option>Britannica</option><option>Yale OYC</option>
                </select>
                <select className="rounded-xl px-4 py-2 bg-white/10 border border-white/15" value={filters.sort} onChange={e=>setFilters(f=>({ ...f, sort: e.target.value as any }))}>
                  <option value="relevance">Relevance</option><option value="citations">Citations</option><option value="newest">Newest</option>
                </select>
              </div>
            </div>
          </div>

          {/* RIGHT: list */}
          <div className="md:col-span-2 space-y-3">
            {list.map(r=>{
              const p=!!chosen[r.url];
              return <ResultCard key={r.url} r={r} picked={p} onToggle={()=>toggle(r)} />;
            })}
          </div>
        </section>
      )}

      <footer className="mt-10 text-sm text-white/70">Educational purposes only. Verify facts and cite properly.</footer>

      {/* Floating Export PDF button — high z-index, big, obvious */}
      {res && !busy && (
        <button
          onClick={exportPDF}
          className="fixed bottom-6 right-6 z-[250] rounded-full px-5 py-3 border border-white/20 bg-white/15 hover:bg-white/25 backdrop-blur shadow-2xl"
          title="Export PDF"
        >
          Export PDF
        </button>
      )}
    </main>
  );
}
