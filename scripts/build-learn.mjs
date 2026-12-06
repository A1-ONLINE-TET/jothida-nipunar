// ஜோதிடம் கற்போம் — learn-src/ → public/learn/ (நிலையான HTML பக்கங்கள்) + public/sitemap.xml + public/robots.txt.
// `npm run build`-இல் vite-க்கு முன் தானாக ஓடும். வெளியீடு git-இல் இல்லை (.gitignore) — மூலம் learn-src/ மட்டும்.
import { readdirSync, mkdirSync, writeFileSync, readFileSync, copyFileSync, rmSync, existsSync, cpSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { indexPage, lessonPage, SITE } from "../learn-src/template.mjs";
import { STAGES } from "../learn-src/course.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "learn-src");
const OUT = join(ROOT, "public", "learn");

export async function loadLessons() {
  const files = readdirSync(join(SRC, "lessons")).filter((f) => /^\d\d-.+\.mjs$/.test(f)).sort();
  const lessons = [];
  for (const f of files) {
    const m = await import(pathToFileURL(join(SRC, "lessons", f)).href);
    const l = { ...m.default };
    l.n = lessons.length + 1;
    l.slug = f.replace(/\.mjs$/, "");
    const words = (l.body + l.why).replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    l.minutes = Math.max(5, Math.round(words / 90)); // தமிழ் வாசிப்பு ≈ 90 சொல்/நிமிடம் (படங்கள் உட்பட)
    lessons.push(l);
  }
  return lessons;
}

export async function buildLearn({ quiet = false } = {}) {
  const lessons = await loadLessons();
  const css = readFileSync(join(SRC, "static", "learn.css"), "utf8");
  const js = readFileSync(join(SRC, "static", "learn.js"), "utf8");
  const V = createHash("sha1").update(css + js).digest("hex").slice(0, 8);
  const ver = (s) => s.replaceAll("__V__", V);
  if (existsSync(OUT)) rmSync(OUT, { recursive: true });
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "learn.css"), css);
  writeFileSync(join(OUT, "learn.js"), js);
  cpSync(join(SRC, "img"), join(OUT, "img"), { recursive: true }); // Canva படங்கள் (1200×600 webp)
  writeFileSync(join(OUT, "index.html"), ver(indexPage(lessons, STAGES)));
  lessons.forEach((l, i) => writeFileSync(join(OUT, `${l.slug}.html`), ver(lessonPage(l, lessons[i - 1], lessons[i + 1], lessons.length))));
  const today = new Date().toISOString().slice(0, 10);
  const urls = [`${SITE}/`, `${SITE}/learn/`, ...lessons.map((l) => `${SITE}/learn/${l.slug}`)];
  writeFileSync(join(ROOT, "public", "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join("\n")}\n</urlset>\n`);
  writeFileSync(join(ROOT, "public", "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
  if (!quiet) console.log(`learn: ${lessons.length} பாடங்கள் → public/learn/`);
  return lessons;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await buildLearn();
