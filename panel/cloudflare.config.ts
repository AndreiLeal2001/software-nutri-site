import { bindings, defineConfig } from 'cf/config';

// Placeholder used only by the local simulator (also in package.json "db:migrate").
// The real database id is wired in P3, when the panel is first deployed.
const LOCAL_D1_ID = '00000000-0000-4000-8000-000000000001';

export default defineConfig({
  worker: {
    name: 'software-nutri-panel',
    compatibilityDate: '2026-09-23',
    env: {
      DB: bindings.d1({ name: 'software-nutri-panel', id: LOCAL_D1_ID }),
    },
  },
});
