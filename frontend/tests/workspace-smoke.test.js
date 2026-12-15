import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (relative) => readFile(path.resolve(here, relative), 'utf8');

test('main dashboard mounts the primary workspace and intelligence views', async () => {
  const page = await read('../src/app/page.js');
  for (const label of ['Overview', 'My Day', 'Tasks', 'Goals', 'Projects', 'Calendar', 'Habits', 'LifeGraph', 'LifeTwin', 'LifePilot', 'LifeRadar', 'AI Assistant', 'Life Domains']) {
    assert.ok(page.includes(label), `Dashboard is missing ${label}`);
  }
  assert.ok(page.includes('<AIAssistant request={request}/>'));
  assert.ok(page.includes('<Phase5Workspace request={request}/>'));
});

test('Phase 5 workspace defines all eight requested domains and API integration', async () => {
  const component = await read('../src/components/Phase5Workspace.js');
  for (const domain of ['finance', 'education', 'career', 'wellness', 'family', 'documents', 'knowledge', 'journal']) {
    assert.ok(component.includes(`id: '${domain}'`), `Phase 5 domain missing: ${domain}`);
  }
  assert.ok(component.includes('/phase5/'));
});

test('dashboard and Phase 5 stylesheet files exist and are non-empty', async () => {
  const css = await read('../src/app/globals.css');
  assert.ok(css.length > 1000);
  const phase5 = await read('../src/components/Phase5Workspace.js');
  assert.ok(phase5.length > 1000);
});

test('known mojibake sequences are absent from the main dashboard', async () => {
  const page = await read('../src/app/page.js');
  assert.doesNotMatch(page, /â€¦|âœ¦|â€”|â€“/);
});
