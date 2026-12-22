import { readdirSync, readFileSync } from 'node:fs';
import { Miniflare } from 'miniflare';

export interface TestDb {
  db: D1Database;
  dispose: () => Promise<void>;
}

/** Splits a migration into statements; triggers (BEGIN ... END;) stay whole. */
function statements(sql: string): string[] {
  const clean = sql.replace(/^\s*--.*$/gm, '');
  return (clean.match(/\s*CREATE TRIGGER[\s\S]*?END;|[^;]+;/g) ?? []).map((s) => s.trim()).filter(Boolean);
}

/** Real D1 (SQLite in workerd) in memory, with every migration applied. */
export async function openTestDb(): Promise<TestDb> {
  const mf = new Miniflare({
    workers: [
      {
        config: {
          name: 'test',
          compatibilityDate: '2026-09-23',
          manifest: {
            mainModule: 'index.js',
            modulesRoot: '/',
            modules: {
              'index.js': { type: 'esm', contents: 'export default { fetch: () => new Response() }' },
            },
          },
          env: { DB: { type: 'd1', id: 'test' } },
        },
      },
    ],
  });
  const db = (await mf.getD1Database('DB')) as unknown as D1Database;
  const dir = new URL('../migrations/', import.meta.url);
  for (const file of readdirSync(dir).sort()) {
    for (const sql of statements(readFileSync(new URL(file, dir), 'utf8'))) await db.prepare(sql).run();
  }
  return { db, dispose: () => mf.dispose() };
}
