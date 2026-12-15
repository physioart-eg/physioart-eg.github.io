// Generates supabase/seed/seed.sql from content.mjs (run: node supabase/seed/build-seed.mjs)
import { services, faqs, branches, settings } from './content.mjs';
import { writeFileSync } from 'node:fs';
const q = (s) => s == null ? 'null' : `$q$${s}$q$`;
const j = (o) => `$j$${JSON.stringify(o)}$j$::jsonb`;
let sql = '-- Seed content (idempotent for services/settings)\n';
for (const s of services) {
  sql += `insert into public.services(slug,category,icon,sort,title,subtitle,summary,sections,warnings,faq,content_status) values (${q(s.slug)},${q(s.category)},${q(s.icon)},${s.sort},${q(s.title)},${q(s.subtitle)},${q(s.summary)},${j(s.sections)},${j(s.warnings)},${j(s.faq)},${q(s.content_status || 'published')}) on conflict (slug) do nothing;\n`;
}
sql += `insert into public.faqs(question,answer,sort) select * from (values ${faqs.map(([a, b], i) => `(${q(a)},${q(b)},${(i + 1) * 10})`).join(',')}) v where not exists (select 1 from public.faqs);\n`;
sql += `insert into public.branches(name,address,days,hours,schedule_confirmed,sort) select * from (values ${branches.map(b => `(${q(b.name)},${q(b.address)},${q(b.days)},${q(b.hours)},${b.schedule_confirmed},${b.sort})`).join(',')}) v where not exists (select 1 from public.branches);\n`;
for (const [k, v] of Object.entries(settings)) sql += `insert into public.settings(key,value) values (${q(k)},${j(v)}) on conflict (key) do nothing;\n`;
writeFileSync(new URL('./seed.sql', import.meta.url), sql);
console.log('bytes', sql.length);
