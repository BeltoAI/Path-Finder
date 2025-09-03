import { NextResponse } from "next/server";
export const runtime = "nodejs";

type Level = "Beginner" | "Intermediate" | "Advanced";
type Source = "Wikipedia" | "OpenAlex" | "Open Library" | "MIT OCW" | "arXiv" | "OpenStax" | "Khan Academy" | "Britannica" | "Yale OYC";
type Resource = { title:string; url:string; source:Source; snippet?:string; year?:number; authors?:string; citedBy?:number; level:Level; reason?:string; score?:number; image?:string; };

const MINIBELTO_URL = process.env.MINIBELTO_URL || "http://minibelto.duckdns.org:8007";
const UA = { "User-Agent": "PathFinder/quality (+educational)" };

async function j<T>(url: string, init?: RequestInit, t=10000): Promise<T> {
  const c = new AbortController(); const id = setTimeout(()=>c.abort(), t);
  try { const r = await fetch(url, { ...init, signal: c.signal, headers:{...UA, ...(init?.headers||{})} }); if(!r.ok) throw new Error(String(r.status)); return await r.json() as T; }
  finally { clearTimeout(id); }
}
async function txt(url: string, t=10000): Promise<string> {
  const c = new AbortController(); const id = setTimeout(()=>c.abort(), t);
  try { const r = await fetch(url, { signal: c.signal, headers: UA }); if(!r.ok) throw new Error(String(r.status)); return await r.text(); }
  finally { clearTimeout(id); }
}

/* hash embeddings + cosine */
function embed(s:string){ const v=new Float32Array(256); const str=(s||"").toLowerCase().replace(/\s+/g," "); for(let i=0;i<str.length-2;i++){ const tri=str.slice(i,i+3); let h=2166136261; for(let k=0;k<3;k++){ h^=tri.charCodeAt(k); h+=(h<<1)+(h<<4)+(h<<7)+(h<<8)+(h<<24);} v[(h>>>0)%256]+=1; } let n=0; for(let i=0;i<256;i++) n+=v[i]*v[i]; n=Math.sqrt(n)||1; for(let i=0;i<256;i++) v[i]/=n; return v; }
function cosine(a:Float32Array,b:Float32Array){ let s=0; for(let i=0;i<256;i++) s+=a[i]*b[i]; return s; }

/* light BM25-ish score */
function bm25(query:string, doc:string){
  const q = query.toLowerCase().split(/\W+/).filter(Boolean);
  const D = doc.toLowerCase();
  const tf = (t:string)=> (D.match(new RegExp(`\\b${t}\\b`, "g"))||[]).length;
  const L = Math.max(50, D.split(/\s+/).length);
  let s=0;
  for(const t of q){
    const f=tf(t);
    if(!f) continue;
    const idf = 1.5; // fixed small corpus
    const k1 = 1.2, b=0.75;
    s += idf * ((f*(k1+1))/(f + k1*(1-b + b*(L/300))));
  }
  return s;
}

/* topic detection */
function detectTopic(q:string): "history"|"stem"|"general"{
  const l=q.toLowerCase();
  if(/revolution|empire|war|ancient|renaissance|medieval|industrial|history|civilization|dynasty/.test(l)) return "history";
  if(/math|algebra|physics|gradient|diffusion|neural|transformer|algorithm|biology|chemistry|statistics/.test(l)) return "stem";
  return "general";
}

/* sources (existing + new site-scoped scrapes) */
async function wikipedia(q:string){
  try{
    const url = `https://en.wikipedia.org/w/rest.php/v1/search/title?q=${encodeURIComponent(q)}&limit=6`;
    const data = await j<{pages:any[]}>(url);
    const items: Resource[] = [];
    for(const p of data.pages||[]){
      const title = p.title as string; const key = p.key || title;
      let snippet = p.description || p.excerpt || "Wikipedia entry";
      if(items.length===0){ try{ const sum = await j<any>(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(key)}`); snippet = sum?.extract || snippet; }catch{} }
      items.push({ title, url:`https://en.wikipedia.org/wiki/${encodeURIComponent(key)}`, source:"Wikipedia", snippet, level:"Beginner", reason:"High-level overview" });
    }
    return items;
  }catch{return[]}
}
async function openalex(q:string){
  try{
    const url=`https://api.openalex.org/works?search=${encodeURIComponent(q)}&per_page=8&filter=language:en,is_paratext:false&sort=relevance_score:desc`;
    const data = await j<{results:any[]}>(url);
    return (data.results||[]).map(w=>{
      const link = w?.primary_location?.landing_page_url || w?.primary_location?.pdf_url || w?.id || "#";
      const authors = (w?.authorships||[]).map((a:any)=>a?.author?.display_name).filter(Boolean).slice(0,6).join(", ");
      const year = w?.publication_year ? Number(w.publication_year) : undefined;
      const cited = typeof w?.cited_by_count==="number" ? w.cited_by_count : undefined;
      const venue = w?.host_venue?.display_name;
      return { title: w?.display_name||"Untitled", url:link, source:"OpenAlex" as const, authors, year, citedBy:cited, level:"Advanced", snippet: venue ? `${venue} • cited ${cited??0}` : `Cited ${cited??0}`, reason: cited&&cited>50 ? "Highly cited" : "Relevant peer-reviewed" } as Resource;
    });
  }catch{return[]}
}
async function arxiv(q:string){
  try{
    const url=`https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(q)}&start=0&max_results=8`;
    const xml = await txt(url, 12000);
    const entries = xml.split("<entry>").slice(1).map(e => "<entry>"+e);
    const pick = (e:string, tag:string) => (e.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`,"i"))?.[1]||"").replace(/\s+/g," ").trim();
    const pickAll = (e:string, tag:string) => Array.from(e.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`,"ig"))).map(m=>m[1]);
    return entries.map((e)=>{
      const title = pick(e,"title");
      const id = (e.match(/<id>([\s\S]*?)<\/id>/i)?.[1]||"").trim();
      const link = (e.match(/<link[^>]+href="([^"]+)"/i)?.[1]) || id || "#";
      const published = pick(e,"published"); const year = published ? Number(published.slice(0,4)) : undefined;
      const authors = pickAll(e,"name").join(", ");
      const summary = pick(e,"summary");
      return { title, url: link, source:"arXiv" as const, authors, year, level:"Advanced", snippet: summary ? summary.slice(0,220)+"…" : "Preprint (arXiv)", reason:"Latest preprints / fast-moving research" } as Resource;
    }).slice(0,8);
  }catch{return[]}
}
async function openlibrary(q:string){
  try{
    const url=`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=8`;
    const data = await j<{docs:any[]}>(url);
    return (data.docs||[]).map(d=>{
      const title = d.title || "Untitled";
      const authors = Array.isArray(d.author_name)? d.author_name.slice(0,4).join(", "):undefined;
      const year = d.first_publish_year? Number(d.first_publish_year):undefined;
      const key = d.key || (d.edition_key?.[0] ? `/books/${d.edition_key[0]}` : "");
      return { title, url:`https://openlibrary.org${key}`, source:"Open Library" as const, authors, year, level:"Intermediate", snippet:"Textbook/monograph", reason:"Book-length, often foundational" } as Resource;
    });
  }catch{return[]}
}
async function mitocw(q:string){
  try{
    const r = await fetch(`https://ocw.mit.edu/search/?q=${encodeURIComponent(q)}`, { headers: UA }); if(!r.ok) throw new Error("ocw");
    const html = await r.text();
    const out: Resource[]=[]; const re=/<a[^>]+href="(\/courses\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi; const strip=(s:string)=>s.replace(/<[^>]*>/g,"").replace(/\s+/g," ").trim();
    const seen=new Set<string>(); let m:RegExpExecArray|null;
    while((m=re.exec(html)) && out.length<8){ const href=m[1]; const t=strip(m[2]); if(!t||seen.has(href)) continue; seen.add(href);
      out.push({ title:t, url:`https://ocw.mit.edu${href}`, source:"MIT OCW", level:"Intermediate", snippet:"Full course materials (MIT OCW)", reason:"University-grade course" });
    }
    return out;
  }catch{return[]}
}
/* OpenStax via site-scoped DDG */
async function openstax(q:string){
  try{
    const url = `https://duckduckgo.com/html/?q=${encodeURIComponent("site:openstax.org "+q)}`;
    const html = await txt(url, 10000);
    const out: Resource[] = [];
    const re = /<a rel="nofollow" class="result__a" href="([^"]+)">([\s\S]*?)<\/a>[\s\S]*?<div class="result__snippet">([\s\S]*?)<\/div>/gi;
    const strip=(s:string)=>s.replace(/<[^>]*>/g,"").replace(/\s+/g," ").trim();
    let m:RegExpExecArray|null; const seen = new Set<string>();
    while((m = re.exec(html)) && out.length<6){
      const link = m[1]; if(!link.includes("openstax.org") || seen.has(link)) continue; seen.add(link);
      const title = strip(m[2]); const snippet = strip(m[3]);
      out.push({ title, url: link, source:"OpenStax", level:"Intermediate", snippet: snippet || "OpenStax textbook/resource", reason:"Peer-reviewed OER textbook" });
    }
    return out;
  }catch{ return []; }
}
/* Khan Academy (site-scoped) */
async function khan(q:string){
  try{
    const url = `https://duckduckgo.com/html/?q=${encodeURIComponent("site:khanacademy.org "+q)}`;
    const html = await txt(url, 10000);
    const out: Resource[] = [];
    const re = /<a rel="nofollow" class="result__a" href="([^"]+)">([\s\S]*?)<\/a>[\s\S]*?<div class="result__snippet">([\s\S]*?)<\/div>/gi;
    const strip=(s:string)=>s.replace(/<[^>]*>/g,"").replace(/\s+/g," ").trim();
    let m:RegExpExecArray|null; const seen = new Set<string>();
    while((m = re.exec(html)) && out.length<6){
      const link = m[1]; if(!link.includes("khanacademy.org") || seen.has(link)) continue; seen.add(link);
      const title = strip(m[2]); const snippet = strip(m[3]);
      out.push({ title, url: link, source:"Khan Academy", level:"Beginner", snippet: snippet || "Khan Academy lesson/video", reason:"Trusted beginner-friendly lessons" });
    }
    return out;
  }catch{ return []; }
}
/* Britannica (site-scoped) */
async function britannica(q:string){
  try{
    const url = `https://duckduckgo.com/html/?q=${encodeURIComponent("site:britannica.com "+q)}`;
    const html = await txt(url, 10000);
    const out: Resource[] = [];
    const re = /<a rel="nofollow" class="result__a" href="([^"]+)">([\s\S]*?)<\/a>[\s\S]*?<div class="result__snippet">([\s\S]*?)<\/div>/gi;
    const strip=(s:string)=>s.replace(/<[^>]*>/g,"").replace(/\s+/g," ").trim();
    let m:RegExpExecArray|null; const seen = new Set<string>();
    while((m = re.exec(html)) && out.length<6){
      const link = m[1]; if(!link.includes("britannica.com") || seen.has(link)) continue; seen.add(link);
      const title = strip(m[2]); const snippet = strip(m[3]);
      out.push({ title, url: link, source:"Britannica", level:"Beginner", snippet: snippet || "Encyclopedia summary", reason:"Curated reference for history/general" });
    }
    return out;
  }catch{ return []; }
}
/* Yale Open Courses (site-scoped) */
async function yaleOYC(q:string){
  try{
    const url = `https://duckduckgo.com/html/?q=${encodeURIComponent("site:oyc.yale.edu "+q)}`;
    const html = await txt(url, 10000);
    const out: Resource[] = [];
    const re = /<a rel="nofollow" class="result__a" href="([^"]+)">([\s\S]*?)<\/a>[\s\S]*?<div class="result__snippet">([\s\S]*?)<\/div>/gi;
    const strip=(s:string)=>s.replace(/<[^>]*>/g,"").replace(/\s+/g," ").trim();
    let m:RegExpExecArray|null; const seen = new Set<string>();
    while((m = re.exec(html)) && out.length<6){
      const link = m[1]; if(!link.includes("oyc.yale.edu") || seen.has(link)) continue; seen.add(link);
      const title = strip(m[2]); const snippet = strip(m[3]);
      out.push({ title, url: link, source:"Yale OYC", level:"Intermediate", snippet: snippet || "Open Yale course", reason:"University lecture series" });
    }
    return out;
  }catch{ return []; }
}

/* OG preview (top N) */
async function enrichOg(items: Resource[], topN=10): Promise<Resource[]> {
  const take = items.slice(0, topN);
  const tasks = take.map(async (r) => {
    try{
      const c = new AbortController(); const id=setTimeout(()=>c.abort(), 3500);
      const res = await fetch(r.url, { headers: UA, signal: c.signal, redirect:"follow" });
      const html = await res.text(); clearTimeout(id);
      const pick = (p:string)=> {
        const rx = new RegExp(`<meta[^>]+property=["']${p}["'][^>]+content=["']([^"']+)["']`, "i");
        const m = html.match(rx); return m?.[1];
      };
      const img = pick("og:image") || pick("twitter:image");
      const t = pick("og:title"); const d = pick("og:description");
      return { ...r, title: t || r.title, snippet: d || r.snippet, image: img };
    }catch{ return r; }
  });
  const enriched = await Promise.all(tasks);
  const map = new Map(enriched.map(e=>[e.url, e]));
  return items.map(it => map.get(it.url) || it);
}

/* refine with local LLM (optional) */
async function refine(topic: string): Promise<{must:string[]; should:string[]; exclude:string[]}> {
  try {
    const ep = `${MINIBELTO_URL.replace(/\/$/,"")}/v1/completions`;
    const prompt = `Return ONLY JSON: {"must":[],"should":[],"exclude":[]}. "must": 2-5 core terms; "should": 3-8 variants; "exclude": confusers. Topic: ${topic}`;
    const r = await fetch(ep, { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ model:"local", prompt, max_tokens:200, temperature:0.1 }) });
    const js = await r.json(); const txt = js?.choices?.[0]?.text || "{}"; const o = JSON.parse(txt);
    return { must: (o.must||[]).slice(0,6), should: (o.should||[]).slice(0,10), exclude: (o.exclude||[]).slice(0,8) };
  } catch {
    const toks = topic.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    return { must:toks.slice(0,4), should:toks.slice(4,10), exclude:[] };
  }
}

export async function POST(req: Request){
  try{
    const { q } = await req.json(); const topic = String(q||"").trim();
    if(!topic || topic.length<2) return NextResponse.json({ error:"query_too_short" }, { status:400 });

    const domain = detectTopic(topic);
    const refined = await refine(topic);
    const tokens = [...refined.must, ...refined.should].slice(0,12).filter(Boolean);
    const qx = tokens.length ? tokens.join(" ") : topic;

    const tasks: Promise<Resource[]>[] = [
      wikipedia(qx),
      openalex(qx),
      openlibrary(qx),
      mitocw(qx),
      arxiv(qx),
      openstax(qx),
      khan(qx),
    ];
    if(domain==="history"){ tasks.push(britannica(qx), yaleOYC(qx)); }

    let merged: Resource[] = (await Promise.all(tasks)).flat();

    // dedupe by URL+title
    const seen = new Set<string>();
    merged = merged.filter(r=>{ const k=(r.url+"|"+r.title).toLowerCase(); if(seen.has(k)) return false; seen.add(k); return true; });

    // base weighting by source “trust”
    const baseWeight: Record<Source, number> = {
      "OpenAlex":1.05, "arXiv":1.0, "MIT OCW":0.98, "OpenStax":0.96, "Yale OYC":0.95, "Khan Academy":0.92,
      "Open Library":0.90, "Wikipedia":0.86, "Britannica":0.94
    };

    // BM25 + semantic
    const qvec = embed(topic + " " + tokens.join(" "));
    merged = merged.map(r=>{
      const text = `${r.title} ${r.snippet||""} ${r.authors||""}`;
      const bm = bm25(topic, text);
      const sim = cosine(qvec, embed(text));
      const trust = baseWeight[r.source] || 0.85;
      const cite = r.citedBy? Math.min(0.35, Math.log10(r.citedBy+1)*0.12):0;
      const recency = r.year? Math.max(0, Math.min(0.2, (r.year-1990)*0.004)):0;
      const score = trust + 0.45*bm + 0.35*sim + cite + recency;
      return { ...r, score: +score.toFixed(4) };
    }).sort((a,b)=>(b.score! - a.score!));

    // OG previews for top results
    merged = await enrichOg(merged, 12);

    const grouped = {
      overview: merged.filter(r=>r.source==="Wikipedia"||r.source==="Britannica").slice(0,3),
      courses: merged.filter(r=>r.source==="MIT OCW"||r.source==="Khan Academy"||r.source==="Yale OYC").slice(0,8),
      books: merged.filter(r=>r.source==="Open Library"||r.source==="OpenStax").slice(0,10),
      papers: merged.filter(r=>r.source==="OpenAlex"||r.source==="arXiv").slice(0,12),
      top: merged.slice(0,16), total: merged.length
    };

    const focusTerms = [...refined.must, ...refined.should].filter(Boolean);
    const citations = grouped.top.map((r,i)=>({ n:i+1, title:r.title, url:r.url }));
    const kp = grouped.overview[0] ? {
      title: grouped.overview[0].title,
      url: grouped.overview[0].url,
      summary: grouped.overview[0].snippet || ""
    } : null;

    // lightweight brief
    let brief = "";
    try{
      const links = grouped.top.slice(0,8).map((r,i)=>`${i+1}. ${r.title} -> ${r.url}`).join("\n");
      const prompt = `Create a concise educational overview for "${topic}" with: Summary (3-5 sentences), 5 key concepts, 3 pitfalls. Use [n] citations from these links:\n${links}`;
      const r = await fetch(`${MINIBELTO_URL.replace(/\/$/,"")}/v1/completions`, { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ model:"local", prompt, max_tokens:500, temperature:0.3 })});
      const js = await r.json(); brief = js?.choices?.[0]?.text?.trim?.() || "";
    }catch{}

    return NextResponse.json({
      ok:true, topic,
      brief: brief || `Focus terms: ${focusTerms.join(", ") || topic}`,
      focusTerms, citations, knowledge: kp,
      counts:{ total: grouped.total, overview: grouped.overview.length, courses: grouped.courses.length, books: grouped.books.length, papers: grouped.papers.length },
      grouped
    });
  }catch(e:any){
    return NextResponse.json({ ok:false, error:String(e) }, { status:500 });
  }
}
