import {
  getPostsCollection,
  sanitizePostPayload,
  serializePost,
  verifyAdminPin,
} from './_mongodb.js';

export default async function handler(req, res) {
  try {
    const collection = await getPostsCollection();

    if (req.method === 'GET') {
      const isAdmin = verifyAdminPin(req);
      const query = isAdmin ? {} : { visibility: { $ne: 'private' } };
      const docs = await collection.find(query).sort({ createdAt: -1 }).toArray();
      return res.status(200).json(docs.map(serializePost));
    }

    if (req.method === 'POST') {
      if (!verifyAdminPin(req)) {
        return res.status(401).json({ error: 'Admin PIN required to create entries.' });
      }

      const { data, error } = sanitizePostPayload(req.body, { isCreate: true });
      if (error) {
        return res.status(400).json({ error });
      }

      const newDocument = {
        ...data,
        createdAt: new Date().toISOString(),
      };

      const result = await collection.insertOne(newDocument);
      return res.status(201).json({
        id: result.insertedId.toString(),
        ...newDocument,
      });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  } catch (err) {
    console.error('API /api/posts error:', err);
    return res.status(500).json({ error: 'Failed to process posts request.' });
  }
}
