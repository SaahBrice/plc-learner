import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as progress from './progress.js';

// The PLC engine runs in the browser; this server only stores progress and saved Lab programs.
// A Modbus TCP bridge to the simulated plant will be added here in the communication stage.
const app = express();
app.use(express.json({ limit: '512kb' }));

app.get('/api/progress', async (_req, res) => res.json(await progress.load()));
app.post('/api/progress/lesson', async (req, res) => {
  const { lessonId, stars, mistakes } = req.body ?? {};
  res.json(await progress.completeLesson(String(lessonId), Number(stars) || 0, Array.isArray(mistakes) ? mistakes.map(String) : []));
});
app.post('/api/progress/review', async (req, res) => {
  const { itemId, correct } = req.body ?? {};
  res.json(await progress.resolveMistake(String(itemId), !!correct));
});
app.post('/api/drills/result', async (req, res) => {
  const { id, correct, retry } = req.body ?? {};
  const sid = String(id);
  if (!/^drill:[a-z]+:\d+$/.test(sid)) return res.status(400).json({ error: 'bad drill id' });
  res.json(await progress.drillResult(sid, sid.split(':')[1], !!correct, !!retry));
});
app.post('/api/progress/freenav', async (req, res) => res.json(await progress.setFreeNav(!!req.body?.on)));
app.post('/api/progress/reset', async (_req, res) => res.json(await progress.reset()));
app.post('/api/progress/import', async (req, res) => {
  if (!req.body || typeof req.body !== 'object' || !req.body.lessons) return res.status(400).json({ error: 'not a progress file' });
  res.json(await progress.importAll(req.body));
});
app.post('/api/snippets', async (req, res) => {
  const { id, name, plant, lang, code } = req.body ?? {};
  res.json(
    await progress.saveSnippet({
      id: String(id),
      name: String(name || 'Untitled'),
      plant: String(plant ?? 'motorStarter'),
      lang: lang === 'st' ? 'st' : 'ladder',
      code: String(code ?? ''),
    }),
  );
});
app.delete('/api/snippets/:id', async (req, res) => res.json(await progress.deleteSnippet(req.params.id)));

// Production: serve the built app.
if (process.env.NODE_ENV === 'production') {
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const PORT = Number(process.env.PORT) || (process.env.NODE_ENV === 'production' ? 5173 : 3001);
app.listen(PORT, '127.0.0.1', () => console.log(`PLC Learner API on http://127.0.0.1:${PORT}`));
