"use client";
export function SuggestChips({ items, onPick }:{ items:string[]; onPick:(v:string)=>void }){
  return (
    <div className="flex flex-wrap gap-2 mt-4 justify-center">
      {items.map(s=> <button key={s} className="chip" onClick={()=>onPick(s)}>{s}</button>)}
    </div>
  );
}
