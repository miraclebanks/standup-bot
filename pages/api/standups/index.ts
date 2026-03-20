import type { NextApiRequest, NextApiResponse } from 'next';
import prisma from '@/lib/db';
import { scheduleConfig, unscheduleConfig } from '@/lib/scheduler';
import { joinChannel } from '@/lib/slack';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    const standups = await prisma.standupConfig.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { runs: true } } },
    });
    return res.json(standups);
  }

  if (req.method === 'POST') {
    const { name, questions, schedule, channelId, channelName, participants, timezone, questionMode } = req.body;
    if (!name || !questions?.length || !schedule || !channelId || !participants?.length) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const standup = await prisma.standupConfig.create({
      data: {
        name,
        questions: JSON.stringify(questions),
        schedule,
        channelId,
        channelName: channelName || channelId,
        participants: JSON.stringify(participants),
        timezone: timezone || 'America/New_York',
        questionMode: questionMode || 'one_by_one',
        active: true,
      },
    });
    scheduleConfig(standup.id, standup.schedule, standup.name);
    await joinChannel(channelId);
    return res.status(201).json(standup);
  }

  return res.status(405).end();
}
