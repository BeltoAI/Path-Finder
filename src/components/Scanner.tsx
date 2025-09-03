"use client";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
const sources = ["Wikipedia","MIT OCW","Open Library","OpenAlex"];
const bars = ["▁","▂","▃","▄","▅","▆","▇","█"];
const r = (n:number)=>Math.floor(Math.random()*n);

export function Scanner({ topic, running }: { topic: string; running: boolean }) {
  const [tick, setTick] = useState(0);
  const [lines, setLines] = useState<string[]>([]);
  const tokens = useMemo(()=> topic.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).slice(0,8) || ["learning","topic"],[topic]);

  useEffect(()=>{ if(!running){setLines([]); return;} setLines([]); const id=setInterval(()=>setTick(t=>t+1),100); return ()=>clearInterval(id);},[running]);
  useEffect(()=>{ if(!running) return; const src = sources[tick % sources.length]; const tok = tokens[r(tokens.length)]; const graph = Array.from({length: 18}, ()=>bars[r(bars.length)]).join(""); const row = `[${new Date().toLocaleTimeString()}] scan:${src} term:${tok}  ${graph}`; setLines(p=> (p.length>12? [...p.slice(1),row]:[...p,row])); },[tick,running,tokens]);
  const progress = Math.min(1,(tick%80)/80);

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs uppercase tracking-wide opacity-80">Search Scanner</div>
        <div className="text-xs opacity-70">{running?"Crawling…":"Idle"}</div>
      </div>
      <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden mb-2">
        <motion.div className="h-full" style={{background:"linear-gradient(90deg, rgba(123,97,255,.8), rgba(0,212,255,.8))"}}
          initial={{ width: "0%" }} animate={{ width: running? `${Math.round(progress*100)}%` : "0%" }} transition={{ duration: .1, ease: "linear" }}/>
      </div>
      <div className="font-mono text-[11px] leading-4 h-32 overflow-hidden">
        <AnimatePresence initial={false}>
          {lines.map((l,i)=>(
            <motion.div key={i+"-"+l.slice(-6)} initial={{opacity:0,y:6}} animate={{opacity:.95,y:0}} exit={{opacity:0,y:-6}} transition={{duration:.12}} className="opacity-90">
              {l}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
