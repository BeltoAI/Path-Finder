"use client";
import { jsPDF } from "jspdf";
import type { Resource } from "./ResultCard";

export async function exportReportPDF(topic:string, overview:string|undefined, focus:string[], items:Resource[], refs:{n:number;title:string;url:string}[]) {
  const doc = new jsPDF({ unit:"pt", format:"a4" });
  const page = { w: 595.28, h: 841.89, m: 56 };
  const write = (text:string, y:number, size=12, bold=false) => {
    doc.setFont("helvetica", bold? "bold":"normal");
    doc.setFontSize(size);
    doc.text(text, page.m, y);
  };
  // page numbers
  const addFoot = () => {
    const n = doc.getNumberOfPages();
    doc.setPage(n);
    doc.setFontSize(9);
    doc.setTextColor(150);
    doc.text(`${n}`, page.w - page.m, page.h - 20, { align:"right" });
    doc.setTextColor(0);
  };

  // Cover
  write("Path Finder — AI Study Report", 140, 24, true);
  write(`Topic: ${topic}`, 180, 14);
  if(focus.length) write(`Focus terms: ${focus.join(", ")}`, 200, 11);
  write(`Generated: ${new Date().toLocaleString()}`, 220, 11);
  doc.line(page.m, 260, page.w - page.m, 260);
  addFoot();

  // Overview
  doc.addPage(); addFoot();
  write("Overview", 90, 18, true);
  const wrap = (t:string) => doc.splitTextToSize(t, page.w - page.m*2);
  let y = 120;
  if(overview){
    wrap(overview).forEach(line => { if(y>page.h-60){doc.addPage(); addFoot(); y=60;} write(line, y, 12); y+=16; });
  } else {
    write("No overview.", y, 12); y+=16;
  }

  // Learning path
  y+=12; write("Learning Path", y, 15, true); y+=20;
  ["Overview → Course → Book → Papers","Summarize each source you read","Write a one-page synthesis"].forEach((s,i)=>{
    if(y>page.h-60){doc.addPage(); addFoot(); y=60;}
    write(`${i+1}. ${s}`, y, 12); y+=16;
  });

  // Resources
  y+=18; write("Curated Resources", y, 15, true); y+=14;
  items.forEach((r,i)=>{
    const meta = [
      r.source,
      typeof r.year==="number"?`• ${r.year}`:null,
      typeof r.citedBy==="number"?`• cited ${r.citedBy}`:null,
      r.level?`• ${r.level}`:null
    ].filter(Boolean).join(" ");
    const head = `${i+1}. ${r.title} ${meta?`(${meta})`:``}`;
    const body = r.snippet ? `Note: ${r.snippet}` : (r.reason? `Why: ${r.reason}` : "");
    const url = r.url;
    [head, body, url].filter(Boolean).map(wrap).forEach(lines=>{
      lines.forEach(line=>{ if(y>page.h-60){doc.addPage(); addFoot(); y=60;} write(line, y, 11); y+=15; });
      y+=2;
    });
    y+=2;
  });

  // References
  y+=8; if(y>page.h-60){doc.addPage(); addFoot(); y=60;}
  write("References", y, 15, true); y+=18;
  refs.forEach(r=>{
    wrap(`[${r.n}] ${r.title}`).forEach(line=>{ if(y>page.h-60){doc.addPage(); addFoot(); y=60;} write(line, y, 11); y+=14; });
    wrap(r.url).forEach(line=>{ if(y>page.h-60){doc.addPage(); addFoot(); y=60;} write(line, y, 10); y+=13; });
    y+=4;
  });

  doc.save(`path-finder-${topic.toLowerCase().replace(/\s+/g,"-")}.pdf`);
}
