import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import postsHandler from './api/posts.js';
import postByIdHandler from './api/posts/[id].js';
import { sanitizePostPayload, verifyAdminPin } from './api/_mongodb.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface InMemoryPost {
  id: string;
  category: string;
  visibility: string;
  createdAt: string;
  title: string;
  content?: string;
  body?: string;
  bullets?: string[];
  progress?: { completed: number; total: number; unitLabel?: string } | null;
  photos?: Array<{ id: string; url: string; alt: string }>;
  youtube?: {
    title: string;
    channel: string;
    duration: string;
    thumbnailUrl: string;
    videoUrl: string;
    subtitle?: string;
  } | null;
  tags?: string[];
  bookmarked: boolean;
}

const seedPosts: InMemoryPost[] = [
  {
    id: '674f10000000000000000001',
    category: 'experiments',
    visibility: 'public',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    title: 'Mastering 25 Essential Knots',
    content:
      'Followed a step-by-step maritime & bushcraft knot tutorial this morning and tested each one practically with 550 paracord. The bowline and taut-line hitch finally clicked once I practiced tying them blindfolded under tension.',
    body:
      'Followed a step-by-step maritime & bushcraft knot tutorial this morning and tested each one practically with 550 paracord. The bowline and taut-line hitch finally clicked once I practiced tying them blindfolded under tension.',
    progress: {
      completed: 14,
      total: 25,
      unitLabel: 'Completed',
    },
    photos: [
      {
        id: 'knot-1',
        url: 'https://lh3.googleusercontent.com/aida/ALJJyrDIapV4daIOuoxXlTVb37Uf9oV0oFpvH-BPgCffXqC5sE3ptmL3QWV6lOY4h6YidY5_6fdWKc8HDB133K-gKBqvihEfx_fxajKy0G8WGVVRApoOBeSvlAzYH908_84MDRMnNeoO76rLprI94ByszzpXWh1j9gwesjLbT2UuvmUu36BFYgo1qD0c7q1QdOHl0GsNr5Gy08GGW__C2TosWubJOKrBJihHdxfUh8Z0NeSQytHSxoIrMQ',
        alt: 'Close-up of a tied bowline rope knot',
      },
      {
        id: 'knot-2',
        url: 'https://lh3.googleusercontent.com/aida/ALJJyrBsY3JeuXizXwluSFD1AmRHYvOFpW5hKKQRZQBq3izdhKQv_bOdfhBEz1gXFwRn7-F4w4wNEdjtdXgqdfSEXe5zvlwpMHZq8b_4MknnaPnUocNeiv4xhXbnzSIsWOA2BLGo3QfHqDfFJXS4YRQ-d8gpzCQReX4i_RhZN_V_KMjCLSkXsFeYsGLK-SERL38j6fA6bHobH-Uw3ZP5b-zDi4NRsRlDsvbErhbVaA7KkFndzwE8AaVeB7V3JlI',
        alt: 'Close-up of a clove hitch knot on a dowel',
      },
    ],
    bookmarked: false,
  },
  {
    id: '674f10000000000000000002',
    category: 'knowledge',
    visibility: 'public',
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    title: 'Key Takeaways: Unlocking Deep Focus & Mindset',
    bullets: [
      'Protect the first 90 minutes of the morning for a single cognitively demanding problem before checking any inbox.',
      "Use a physical shutdown ritual—writing tomorrow's first micro-step—to stop attention residue overnight.",
      'Treat boredom during transitions as training for sustained concentration rather than a cue to reach for a feed.',
    ],
    youtube: {
      title: 'Unlocking Deep Focus & The Architecture of Attention',
      channel: 'Mindset Lab',
      duration: '18:42',
      thumbnailUrl:
        'https://lh3.googleusercontent.com/aida/ALJJyrCKMSsXhVL-i4HfP4CTkeXjxAeZEVCPEIgTyoqWQpeZ3uDdJjiorPNE6wc9qNB6xM0p6ZUdcWm-EpOGtGM4JUglOI1CeyGh0vlcFvdtkrqiw7SA8zR3MRlFtj9nCuMFgrioKGiwhVUcQqpHoqVLbSOze2i5nph6alwOb27zlWfkIbm_INyhZHMS-fEgqebvZsEaw-2LsQpOuk70C_63zuglDL1muMrEsTJ-B44v6vXQxNe8UWxJ1ap_UMhvBR_I',
      videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      subtitle: 'Mindset Lab • Saved to Knowledge Vault',
    },
    bookmarked: false,
  },
  {
    id: '674f10000000000000000003',
    category: 'media',
    visibility: 'private',
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    title: 'Reflections on Interstellar & Time Dilation',
    content:
      "Rewatched the Miller's Planet sequence last night. What hits hardest isn't the orbital mechanics—it's how relativistic time turns every small hesitation into years of missed life back home. It makes you audit what you're spending your own hours on.",
    body:
      "Rewatched the Miller's Planet sequence last night. What hits hardest isn't the orbital mechanics—it's how relativistic time turns every small hesitation into years of missed life back home. It makes you audit what you're spending your own hours on.",
    tags: ['#SciFi', '#Mindset'],
    bookmarked: false,
  },
];

let memoryStore: InMemoryPost[] = [...seedPosts];

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const hasMongo = Boolean(process.env.MONGODB_URI);

  app.use(express.json({ limit: '6mb' }));

  app.all('/api/posts', async (req, res) => {
    if (hasMongo) {
      return postsHandler(req, res);
    }

    if (req.method === 'GET') {
      const isAdmin = verifyAdminPin(req);
      const visible = isAdmin
        ? memoryStore
        : memoryStore.filter((p) => p.visibility !== 'private');
      const sorted = [...visible].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      return res.status(200).json(sorted);
    }

    if (req.method === 'POST') {
      if (!verifyAdminPin(req)) {
        return res.status(401).json({ error: 'Admin PIN required to create entries.' });
      }
      const { data, error } = sanitizePostPayload(req.body, { isCreate: true });
      if (error || !data) {
        return res.status(400).json({ error: error || 'Invalid payload.' });
      }
      const newPost: InMemoryPost = {
        id: `${Date.now().toString(16).padStart(24, '0').slice(0, 24)}`,
        category: String(data.category || 'sparks'),
        visibility: String(data.visibility || 'public'),
        title: String(data.title || 'New Entry'),
        content: typeof data.content === 'string' ? data.content : undefined,
        body: typeof data.body === 'string' ? data.body : undefined,
        bullets: Array.isArray(data.bullets) ? (data.bullets as string[]) : undefined,
        progress: (data.progress as InMemoryPost['progress']) ?? undefined,
        photos: Array.isArray(data.photos) ? (data.photos as InMemoryPost['photos']) : undefined,
        youtube: (data.youtube as InMemoryPost['youtube']) ?? undefined,
        tags: Array.isArray(data.tags) ? (data.tags as string[]) : undefined,
        bookmarked: false,
        createdAt: new Date().toISOString(),
      };
      memoryStore = [newPost, ...memoryStore];
      return res.status(201).json(newPost);
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  });

  app.all('/api/posts/:id', async (req, res) => {
    if (hasMongo) {
      (req as unknown as { query: Record<string, string> }).query = {
        ...(req.query as Record<string, string>),
        id: req.params.id,
      };
      return postByIdHandler(req, res);
    }

    const id = req.params.id;
    const idx = memoryStore.findIndex((p) => p.id === id);

    if (req.method === 'PUT') {
      if (!verifyAdminPin(req)) {
        return res.status(401).json({ error: 'Admin PIN required to update entries.' });
      }
      if (idx === -1) {
        return res.status(404).json({ error: 'Post not found.' });
      }
      const { data, error } = sanitizePostPayload(req.body, { isCreate: false });
      if (error || !data) {
        return res.status(400).json({ error: error || 'Invalid payload.' });
      }
      const updated: InMemoryPost = {
        ...memoryStore[idx],
        ...(data as Partial<InMemoryPost>),
      };
      memoryStore[idx] = updated;
      return res.status(200).json(updated);
    }

    if (req.method === 'DELETE') {
      if (!verifyAdminPin(req)) {
        return res.status(401).json({ error: 'Admin PIN required to delete entries.' });
      }
      if (idx === -1) {
        return res.status(404).json({ error: 'Post not found.' });
      }
      memoryStore.splice(idx, 1);
      return res.status(200).json({ deleted: true, id });
    }

    res.setHeader('Allow', 'PUT, DELETE');
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Universe of Nelli server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
