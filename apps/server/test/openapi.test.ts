import { afterAll, beforeAll, describe, expect, it } from 'vitest';

process.env.CCN_FAST = '1';
process.env.CCN_PERSIST = '0';

describe('OpenAPI / Swagger UI', () => {
  let srv: Awaited<ReturnType<typeof import('../src/index.js').startServer>>;
  beforeAll(async () => { srv = await (await import('../src/index.js')).startServer(0); });
  afterAll(async () => { await srv.close(); });

  it('phục vụ Swagger UI và spec JSON', async () => {
    const ui = await fetch(`http://127.0.0.1:${srv.port}/docs/`);
    expect(ui.status).toBe(200);
    expect(await ui.text()).toContain('swagger');
    const spec = await (await fetch(`http://127.0.0.1:${srv.port}/docs/json`)).json() as { openapi: string };
    expect(spec.openapi).toMatch(/^3\./);
  });

  const specRoutes = async () => {
    const { openapi } = await import('../src/openapi.js');
    return Object.entries(openapi.paths).flatMap(([path, ops]) =>
      Object.keys(ops).map((m) => ({ method: m.toUpperCase(), url: path.replace(/\{(\w+)\}/g, ':$1') })));
  };

  it('mọi route trong spec đều có thật', async () => {
    for (const r of await specRoutes()) expect(srv.app.hasRoute({ method: r.method as 'GET', url: r.url }), `${r.method} ${r.url}`).toBe(true);
  });

  it('mọi route /api viết trong mã nguồn đều có trong spec', async () => {
    const { readFileSync } = await import('node:fs');
    const documented = new Set((await specRoutes()).map((r) => `${r.method} ${r.url}`));
    for (const file of ['../src/auth.ts', '../src/index.ts']) {
      const src = readFileSync(new URL(file, import.meta.url), 'utf8');
      for (const m of src.matchAll(/app\.(get|post|put|delete)\('(\/api[^']*)'/g)) {
        expect(documented.has(`${m[1]!.toUpperCase()} ${m[2]}`), `${m[1]} ${m[2]} thiếu trong openapi.ts`).toBe(true);
      }
    }
  });
});
