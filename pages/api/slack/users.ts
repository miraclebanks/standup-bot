import type { NextApiRequest, NextApiResponse } from 'next';
import { slack } from '@/lib/slack';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end();
  try {
    const { channelId } = req.query as { channelId?: string };

    const result = await slack.users.list({ limit: 200 });
    const allUsers = (result.members || [])
      .filter((u) => !u.deleted && !u.is_bot && u.id !== 'USLACKBOT')
      .map((u) => ({
        id: u.id!,
        name: u.profile?.display_name || u.profile?.real_name || u.name || u.id!,
        avatar: u.profile?.image_48,
      }));

    if (channelId) {
      const members = await slack.conversations.members({ channel: channelId, limit: 200 });
      const memberSet = new Set(members.members || []);
      return res.json(allUsers.filter((u) => memberSet.has(u.id)));
    }

    return res.json(allUsers);
  } catch (err) {
    console.error('Failed to fetch users:', err);
    return res.status(500).json({ error: 'Failed to fetch users' });
  }
}
