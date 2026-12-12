/**
 * Standalone HTTP mock for the admin backend. Started by Playwright's
 * webServer config alongside `pnpm dev`. Serves the same shape the real
 * Go backend exposes under /api/v1/admin/* so both SSR fetches in the
 * dashboard layout and client-side calls in the page see the same data.
 */

import { createServer } from 'node:http';
import { fakeValue } from './fixtures/fakeValues';
import {
  mockAdminStats,
  mockClientStats,
  mockClients,
  mockExerciseTemplates,
  mockTrainerTags,
  mockTrainerTagsHr,
  mockTrainers,
  mockWebhookStats,
} from './fixtures/mockData';

const PORT = Number(process.env.MOCK_PORT ?? 4555);

function paginate<T>(items: T[], page: number, pageSize: number) {
  const start = (page - 1) * pageSize;
  const slice = items.slice(start, start + pageSize);
  return {
    items: slice,
    page,
    page_size: pageSize,
    total_items: items.length,
    total_pages: Math.max(1, Math.ceil(items.length / pageSize)),
  };
}

function emptyPage(page: number, pageSize: number) {
  return { items: [], page, page_size: pageSize, total_items: 0, total_pages: 1 };
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);
  const path = url.pathname;
  const params = url.searchParams;
  const pg = Number(params.get('page') ?? '1');
  const ps = Number(params.get('page_size') ?? '20');

  const send = (body: unknown, status = 200) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.end(JSON.stringify(body));
    if (process.env.MOCK_DEBUG) {
      console.log(`[mock] ${req.method} ${path} -> ${status} ${JSON.stringify(body).slice(0, 80)}`);
    }
  };

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    return res.end();
  }

  // Token exchange used by the dashboard layout's SSR.
  if (req.method === 'POST' && path === '/api/v1/admin/auth') {
    return send({ token: fakeValue('backend') });
  }

  // Public trainer-tags endpoint (the admin page calls it twice, once per
  // Accept-Language header, to build the EN/HR columns).
  if (path === '/api/v1/trainer-tags') {
    const lang = (req.headers['accept-language'] as string | undefined) ?? 'en';
    return send(lang.startsWith('hr') ? mockTrainerTagsHr : mockTrainerTags);
  }

  if (path.startsWith('/api/v1/admin')) {
    if (path.endsWith('/webhooks/stats')) return send(mockWebhookStats);
    if (path.endsWith('/clients/stats')) return send(mockClientStats);
    if (path.endsWith('/clients')) {
      const search = (params.get('search') ?? '').toLowerCase();
      const trainerId = params.get('trainer_id');
      const unassigned = params.get('unassigned') === 'true';
      let filtered = mockClients;
      if (trainerId) filtered = filtered.filter((c) => c.assigned_trainer_id === trainerId);
      if (unassigned) filtered = filtered.filter((c) => !c.assigned_trainer_id);
      if (search) {
        filtered = filtered.filter((c) =>
          `${c.first_name} ${c.last_name} ${c.email}`.toLowerCase().includes(search),
        );
      }
      return send(paginate(filtered, pg, ps));
    }
    if (path.endsWith('/trainers')) return send(paginate(mockTrainers, pg, ps));
    if (path.endsWith('/exercises/template')) {
      return send(paginate(mockExerciseTemplates, pg, ps));
    }
    if (path.endsWith('/stats')) return send(mockAdminStats);
    return send(emptyPage(pg, ps));
  }

  res.statusCode = 404;
  res.end('not found');
});

server.listen(PORT, () => {
  console.log(`[mock] admin backend listening on http://localhost:${PORT}`);
});
