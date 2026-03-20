import type { NextApiRequest, NextApiResponse } from 'next';
import { slack } from '@/lib/slack';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end();
  try {
    const result = await slack.conversations.list({
      types: 'public_channel,private_channel',
      exclude_archived: true,
      limit: 200,
    });
    const channels = (result.channels || []).map((c) => ({
      id: c.id,
      name: c.name,
    }));
    return res.json(channels);
  } catch (err) {
    console.error('Failed to fetch channels:', err);
    return res.status(500).json({ error: 'Failed to fetch channels' });
  }
}
