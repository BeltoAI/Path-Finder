import { NextResponse } from "next/server";
export const runtime = "nodejs";

const MINIBELTO_URL = process.env.MINIBELTO_URL || "http://minibelto.duckdns.org:8007";
const UA = { "User-Agent": "PathFinder/summarize (+educational)" };

// naive in-memory cache
const cache = new Map<string, { at: number, summary: string }>();
const TTL = 1000 * 60 * 60; // 1h

async function getText(url: string): Promise<string> {
  const c = new AbortController(); const id = setTimeout(()=>c.abort(), 10000);
  try {
    const r = await fetch(url, { headers: UA, signal: c.signal, redirect: "follow" });
    const html = await r.text();
    // strip tags, keep some punctuation
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .slice(0, 25000); // cap
    return text;
  } finally { clearTimeout(id); }
}

async function summarize(url: string, title?: string) {
  const now = Date.now();
  const hit = cache.get(url);
  if (hit && (now - hit.at) < TTL) return hit.summary;

  let text = "";
  try { text = await getText(url); } catch {}
  const ep = `${MINIBELTO_URL.replace(/\/$/,"")}/v1/completions`;
  const prompt = `Summarize the following web page for STUDENTS, in structured bullets. Return:
1) TL;DR (2-3 bullets)
2) Key points (5-8 bullets)
3) What to do next (2-3 bullets)
4) Notable quotes/defs (1-3 short)
Keep neutral, educational, no sales. Page title: ${title||""}
Content (truncated):
${text}`;
  let summary = `No content extracted. Try opening the source.`;
  try {
    const r = await fetch(ep, { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ model:"local", prompt, max_tokens:500, temperature:0.2 })});
    const js = await r.json();
    summary = js?.choices?.[0]?.text?.trim?.() || summary;
  } catch {}
  cache.set(url, { at: now, summary });
  return summary;
}

export async function POST(req: Request){
  try{
    const { url, title } = await req.json();
    if(!url) return NextResponse.json({ ok:false, error:"missing_url" }, { status:400 });
    const summary = await summarize(String(url), String(title||""));
    return NextResponse.json({ ok:true, url, summary });
  }catch(e:any){
    return NextResponse.json({ ok:false, error:String(e) }, { status:500 });
  }
}
