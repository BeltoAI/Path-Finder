import { NextResponse } from "next/server";
export const runtime = "nodejs";
const MINIBELTO_URL = process.env.MINIBELTO_URL || "http://minibelto.duckdns.org:8007";

export async function POST(req: Request){
  try{
    const { url, title, question, summary } = await req.json();
    if(!url || !question) return NextResponse.json({ ok:false, error:"missing_params" }, { status:400 });
    const prompt = `Answer briefly in 4–6 bullet points. No intro, no recap of the provided summary, no quotes, no exhortations.
If unknown, say "Not enough context in this source."
SOURCE TITLE: ${title||""}
SOURCE URL: ${url}
CONDENSED SUMMARY (context only; do not repeat it):
${(summary||"").slice(0,2500)}

QUESTION: ${question}
Return only bullets ("- ...").`;
    const r = await fetch(`${MINIBELTO_URL.replace(/\/$/,"")}/v1/completions`, {
      method:"POST", headers:{ "Content-Type":"application/json" },
      body: JSON.stringify({ model:"local", prompt, max_tokens:220, temperature:0.2 })
    });
    const js = await r.json();
    const answer = (js?.choices?.[0]?.text?.trim?.() || "Not enough context in this source.")
      .replace(/\n{3,}/g, "\n\n");
    return NextResponse.json({ ok:true, answer });
  }catch(e:any){
    return NextResponse.json({ ok:false, error:String(e) }, { status:500 });
  }
}
