"use client";
import { useEffect, useState } from "react";
export function TopProgress({ active }: { active: boolean }) {
  const [w, setW] = useState(0);
  useEffect(()=>{
    if(!active){ setW(0); return; }
    setW(8);
    const id = setInterval(()=> setW(x => Math.min(96, x + 6 + Math.random()*6)), 180);
    return ()=> clearInterval(id);
  },[active]);
  return (
    <div className="fixed top-0 left-0 right-0 z-[100] h-0.5">
      <div className="h-full" style={{
        width: `${active? w : 0}%`,
        background: "linear-gradient(90deg, #7b61ff, #00d4ff)",
        transition: "width .18s ease"
      }} />
    </div>
  );
}
