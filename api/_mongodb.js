import { MongoClient } from 'mongodb';

const DB_NAME = 'universe_of_nelli';
const COLLECTION_NAME = 'posts';

let cachedClient = globalThis._nelliMongoClient || null;
let cachedPromise = globalThis._nelliMongoPromise || null;

export async function getPostsCollection() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not configured.');
  }

  if (cachedClient) {
    return cachedClient.db(DB_NAME).collection(COLLECTION_NAME);
  }

  if (!cachedPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
    });
    cachedPromise = client.connect().then((connected) => {
      cachedClient = connected;
      globalThis._nelliMongoClient = connected;
      return connected;
    });
    globalThis._nelliMongoPromise = cachedPromise;
  }

  const client = await cachedPromise;
  return client.db(DB_NAME).collection(COLLECTION_NAME);
}

export function getExpectedAdminPin() {
  return process.env.ADMIN_PIN || process.env.VITE_ADMIN_PIN || '2026';
}

export function verifyAdminPin(req) {
  const headerPin = req.headers?.['x-admin-pin'];
  const pin = Array.isArray(headerPin) ? headerPin[0] : headerPin;
  if (typeof pin !== 'string' || !pin) return false;
  return pin === getExpectedAdminPin();
}

export function serializePost(doc) {
  if (!doc) return null;
  const { _id, ...rest } = doc;
  return {
    id: typeof _id === 'string' ? _id : _id.toString(),
    ...rest,
  };
}

export function isSafeUrl(value, allowDataImage = false) {
  if (typeof value !== 'string' || !value.trim()) return false;
  if (allowDataImage && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(value)) {
    return true;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const VALID_CATEGORIES = new Set(['knowledge', 'experiments', 'media', 'sparks']);
const VALID_VISIBILITIES = new Set(['public', 'private']);

export function sanitizePostPayload(raw, { isCreate = false } = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { error: 'Invalid request payload.' };
  }

  const doc = {};

  if (raw.title !== undefined) {
    if (typeof raw.title !== 'string') return { error: 'Title must be a string.' };
    const trimmed = raw.title.trim().slice(0, 200);
    if (isCreate && !trimmed) return { error: 'Title is required.' };
    if (trimmed) doc.title = trimmed;
  } else if (isCreate) {
    return { error: 'Title is required.' };
  }

  const textValue = raw.content !== undefined ? raw.content : raw.body;
  if (textValue !== undefined) {
    if (textValue === null) {
      doc.content = '';
      doc.body = '';
    } else if (typeof textValue === 'string') {
      const cleaned = textValue.trim().slice(0, 10000);
      doc.content = cleaned;
      doc.body = cleaned;
    } else {
      return { error: 'Content must be a string.' };
    }
  }

  if (raw.category !== undefined) {
    if (typeof raw.category !== 'string' || !VALID_CATEGORIES.has(raw.category)) {
      return { error: 'Invalid category.' };
    }
    doc.category = raw.category;
  } else if (isCreate) {
    doc.category = 'sparks';
  }

  if (raw.visibility !== undefined) {
    if (typeof raw.visibility !== 'string' || !VALID_VISIBILITIES.has(raw.visibility)) {
      return { error: 'Invalid visibility.' };
    }
    doc.visibility = raw.visibility;
  } else if (isCreate) {
    doc.visibility = 'public';
  }

  if (raw.bullets !== undefined) {
    if (!Array.isArray(raw.bullets)) return { error: 'Bullets must be an array.' };
    doc.bullets = raw.bullets
      .filter((item) => typeof item === 'string' && item.trim().length > 0)
      .map((item) => item.trim().slice(0, 500))
      .slice(0, 25);
  }

  if (raw.tags !== undefined) {
    if (!Array.isArray(raw.tags)) return { error: 'Tags must be an array.' };
    doc.tags = raw.tags
      .filter((t) => typeof t === 'string' && t.trim().length > 0)
      .map((t) => {
        const clean = t.trim().slice(0, 40);
        return clean.startsWith('#') ? clean : `#${clean}`;
      })
      .slice(0, 15);
  }

  if (raw.progress !== undefined) {
    if (raw.progress === null) {
      doc.progress = null;
    } else if (typeof raw.progress === 'object' && !Array.isArray(raw.progress)) {
      const total = Math.max(1, Math.min(10000, Number(raw.progress.total) || 1));
      const completed = Math.max(0, Math.min(total, Number(raw.progress.completed) || 0));
      const unitLabel =
        typeof raw.progress.unitLabel === 'string'
          ? raw.progress.unitLabel.trim().slice(0, 40)
          : 'Completed';
      doc.progress = { completed, total, unitLabel };
    } else {
      return { error: 'Invalid progress tracker format.' };
    }
  }

  if (raw.photos !== undefined) {
    if (!Array.isArray(raw.photos)) return { error: 'Photos must be an array.' };
    const cleanPhotos = [];
    for (const p of raw.photos.slice(0, 6)) {
      if (p && typeof p === 'object' && isSafeUrl(p.url, true)) {
        cleanPhotos.push({
          id: typeof p.id === 'string' ? p.id.slice(0, 60) : `photo-${cleanPhotos.length}`,
          url: p.url,
          alt: typeof p.alt === 'string' ? p.alt.trim().slice(0, 200) : 'Attached photo',
        });
      }
    }
    doc.photos = cleanPhotos;
  }

  if (raw.youtube !== undefined) {
    if (raw.youtube === null) {
      doc.youtube = null;
    } else if (typeof raw.youtube === 'object' && !Array.isArray(raw.youtube)) {
      if (!isSafeUrl(raw.youtube.videoUrl, false)) {
        return { error: 'Invalid YouTube URL.' };
      }
      doc.youtube = {
        title:
          typeof raw.youtube.title === 'string'
            ? raw.youtube.title.trim().slice(0, 200)
            : 'Saved Video',
        channel:
          typeof raw.youtube.channel === 'string'
            ? raw.youtube.channel.trim().slice(0, 100)
            : 'YouTube',
        duration:
          typeof raw.youtube.duration === 'string'
            ? raw.youtube.duration.trim().slice(0, 20)
            : '10:00',
        thumbnailUrl: isSafeUrl(raw.youtube.thumbnailUrl, false)
          ? raw.youtube.thumbnailUrl
          : '',
        videoUrl: raw.youtube.videoUrl,
        subtitle:
          typeof raw.youtube.subtitle === 'string'
            ? raw.youtube.subtitle.trim().slice(0, 200)
            : undefined,
      };
    } else {
      return { error: 'Invalid YouTube attachment.' };
    }
  }

  if (raw.bookmarked !== undefined) {
    doc.bookmarked = Boolean(raw.bookmarked);
  } else if (isCreate) {
    doc.bookmarked = false;
  }

  return { data: doc };
}
