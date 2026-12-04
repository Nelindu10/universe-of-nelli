import { ObjectId } from 'mongodb';
import {
  getPostsCollection,
  sanitizePostPayload,
  serializePost,
  verifyAdminPin,
} from '../_mongodb.js';

function extractId(req) {
  if (req.query && typeof req.query.id === 'string') {
    return req.query.id;
  }
  const url = req.url || '';
  const path = url.split('?')[0];
  const segments = path.split('/').filter(Boolean);
  return segments[segments.length - 1] || '';
}

export default async function handler(req, res) {
  const id = extractId(req);

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid post id.' });
  }

  try {
    const collection = await getPostsCollection();
    const objectId = new ObjectId(id);

    if (req.method === 'PUT') {
      if (!verifyAdminPin(req)) {
        return res.status(401).json({ error: 'Admin PIN required to update entries.' });
      }

      const { data, error } = sanitizePostPayload(req.body, { isCreate: false });
      if (error) {
        return res.status(400).json({ error });
      }

      if (Object.keys(data).length === 0) {
        return res.status(400).json({ error: 'No valid update fields provided.' });
      }

      const updated = await collection.findOneAndUpdate(
        { _id: objectId },
        { $set: { ...data, updatedAt: new Date().toISOString() } },
        { returnDocument: 'after' }
      );

      if (!updated) {
        return res.status(404).json({ error: 'Post not found.' });
      }

      return res.status(200).json(serializePost(updated));
    }

    if (req.method === 'DELETE') {
      if (!verifyAdminPin(req)) {
        return res.status(401).json({ error: 'Admin PIN required to delete entries.' });
      }

      const result = await collection.deleteOne({ _id: objectId });
      if (result.deletedCount === 0) {
        return res.status(404).json({ error: 'Post not found.' });
      }

      return res.status(200).json({ deleted: true, id });
    }

    res.setHeader('Allow', 'PUT, DELETE');
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  } catch (err) {
    console.error('API /api/posts/[id] error:', err);
    return res.status(500).json({ error: 'Failed to process post update/delete.' });
  }
}
