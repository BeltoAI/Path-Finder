"use client";
import { motion } from "framer-motion";
export function TypingDots(){
  return (
    <div className="inline-flex items-center gap-1">
      {Array.from({length:3}).map((_,i)=>(
        <motion.span key={i} className="w-1.5 h-1.5 rounded-full bg-white/80"
          animate={{ y:[0,-3,0], opacity:[.6,1,.6] }}
          transition={{ duration:.8, repeat:Infinity, delay:i*0.15 }} />
      ))}
    </div>
  );
}
