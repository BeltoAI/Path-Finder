import type { Resource } from "@/components/ResultCard";

export function toBibTeX(items: Resource[]): string {
  const L: string[] = [];
  items.forEach((r, i) => {
    const key = `ref${i+1}`;
    const year = r.year || new Date().getFullYear();
    const authors = r.authors || "";
    const url = r.url;
    const title = r.title.replace(/[{}]/g, "");
    const type = r.source === "OpenAlex" || r.source === "arXiv" ? "article" : "misc";
    L.push(`@${type}{${key},
  title = {${title}},
  author = {${authors}},
  year = {${year}},
  howpublished = {${r.source}},
  url = {${url}}
}`);
  });
  return L.join("\n\n");
}

export function toRIS(items: Resource[]): string {
  const L: string[] = [];
  items.forEach((r) => {
    const TY = r.source === "OpenAlex" || r.source === "arXiv" ? "JOUR" : "GEN";
    const year = r.year || new Date().getFullYear();
    const authors = (r.authors || "").split(",").map(s => s.trim()).filter(Boolean);
    L.push(`TY  - ${TY}`);
    authors.forEach(a => L.push(`AU  - ${a}`));
    L.push(`TI  - ${r.title}`);
    L.push(`PY  - ${year}`);
    L.push(`UR  - ${r.url}`);
    L.push(`ER  - `);
  });
  return L.join("\n");
}
