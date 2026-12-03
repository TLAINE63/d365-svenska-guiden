// Ögonblicksbild av de kodade artiklarna (src/data/blogArticles.tsx) till exportfunktionen för artiklar.csv.
// Serverfunktioner kan inte läsa src/, så rubrik, datum, författare och ingress kopieras hit vid dev/build.
// src/test/articleExport.test.ts kontrollerar att bilden stämmer med BLOG_ARTICLES.
import { readFileSync, writeFileSync } from "node:fs";

const src = readFileSync("src/data/blogArticles.tsx", "utf8");
const start = src.indexOf("export const BLOG_ARTICLES");
if (start < 0) throw new Error("BLOG_ARTICLES saknas");
const body = src.slice(start);

const authorConsts = {};
for (const m of src.matchAll(/^const ([A-Z_]+): BlogArticleAuthor = \{([\s\S]*?)^\};/gm)) {
  const name = m[2].match(/name:\s*("(?:[^"\\]|\\.)*")/);
  if (name) authorConsts[m[1]] = JSON.parse(name[1]);
}

const field = (block, key) => {
  const m = block.match(new RegExp(`^    ${key}:\\s*("(?:[^"\\\\]|\\\\.)*")\\s*,`, "m"));
  if (!m) throw new Error(`Fältet ${key} kunde inte läsas i: ${block.slice(0, 80)}`);
  return JSON.parse(m[1]);
};

const articles = body.split(/^  \{\n(?=    slug:)/m).slice(1).map((block) => {
  const a = block.match(/^    author:\s*(?:([A-Z_]+)|\{[^}]*?name:\s*("(?:[^"\\]|\\.)*"))/m);
  if (!a) throw new Error(`Författare kunde inte läsas i: ${block.slice(0, 80)}`);
  const author = a[1] ? authorConsts[a[1]] : JSON.parse(a[2]);
  if (typeof author !== "string") throw new Error(`Okänd författarkonstant ${a[1]}`);
  return { slug: field(block, "slug"), title: field(block, "title"), summary: field(block, "summary"), publishedAt: field(block, "publishedAt"), author };
});

if (articles.length === 0) throw new Error("Inga artiklar hittades");
writeFileSync("supabase/functions/_shared/codedArticles.json", JSON.stringify(articles, null, 2) + "\n");
console.log(`codedArticles.json: ${articles.length} artiklar`);
