"use client";
import { useEffect, useState } from "react";
import type { Resource } from "./ResultCard";

export function Collections({ current }:{ current: Resource[] }){
  const [open,setOpen]=useState(false);
  const [lists,setLists]=useState<Record<string,Resource[]>>({});
  const key="pf.collections.v1";

  useEffect(()=>{ try{ const v=localStorage.getItem(key); if(v) setLists(JSON.parse(v)); }catch{} },[]);
  const save=(name:string, items:Resource[])=>{ const next={...lists,[name]:items}; setLists(next); localStorage.setItem(key, JSON.stringify(next)); };

  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <div className="text-sm uppercase opacity-80">Collections</div>
        <button className="btn" onClick={()=>setOpen(!open)}>{open?"Hide":"Show"}</button>
      </div>
      {open && (
        <div className="mt-3 space-y-2">
          <div className="text-sm opacity-80">Save current selection</div>
          <div className="flex gap-2">
            <input id="colname" className="search-box px-3 py-2 rounded-xl" placeholder="Collection name"/>
            <button className="btn btn-primary" onClick={()=>{ const el=document.getElementById("colname") as HTMLInputElement|null; const name=el?.value?.trim(); if(!name) return; save(name, current); }}>Save</button>
          </div>
          <div className="mt-2 text-sm opacity-80">Your lists:</div>
          <div className="space-y-1">
            {Object.keys(lists).length===0 && <div className="text-sm opacity-60">No collections yet.</div>}
            {Object.entries(lists).map(([n,items])=>(
              <div key={n} className="flex justify-between items-center border border-white/10 rounded-xl px-3 py-2">
                <div className="text-sm">{n} <span className="opacity-60">({items.length})</span></div>
                <a className="btn" href="#" onClick={(e)=>{e.preventDefault(); const blob=new Blob([JSON.stringify(items,null,2)],{type:"application/json"}); const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download=`${n}.json`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);}}>Export JSON</a>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
