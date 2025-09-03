"use client";
import { motion } from "framer-motion";
export function ProgressOrb({ active }:{ active:boolean }){
  return (
    <motion.div
      className="w-8 h-8 rounded-full border border-white/20 bg-white/10 grid place-items-center"
      animate={ active ? { boxShadow:["0 0 0 0 rgba(121,134,255,.0)","0 0 0 12px rgba(121,134,255,.15)","0 0 0 0 rgba(121,134,255,.0)"] } : {} }
      transition={{ duration:1.8, repeat:active?Infinity:0 }}
    >
      <div className="w-3 h-3 rounded-full" style={{ background: "linear-gradient(135deg, rgba(123,97,255,.9), rgba(0,212,255,.9))"}} />
    </motion.div>
  );
}
