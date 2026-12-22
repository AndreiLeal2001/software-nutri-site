import { afterAll, beforeAll, expect, it } from 'vitest';
import { openTestDb, type TestDb } from './helpers.ts';

let t: TestDb;
beforeAll(async () => {
  t = await openTestDb();
});
afterAll(() => t.dispose());

it('keeps the audit log append-only', async () => {
  await t.db.prepare("INSERT INTO audit_log (at, actor, action) VALUES ('2026-01-01', 'a', 'x')").run();
  await expect(t.db.prepare("UPDATE audit_log SET actor = 'b'").run()).rejects.toThrow(/append-only/);
  await expect(t.db.prepare('DELETE FROM audit_log').run()).rejects.toThrow(/append-only/);
});

it('rejects an unknown status', async () => {
  const insert = t.db.prepare(
    "INSERT INTO posts (id, status, title, created_at, updated_at, updated_by) VALUES ('p', 'live', 't', '', '', '')",
  );
  await expect(insert.run()).rejects.toThrow(/CHECK/);
});
