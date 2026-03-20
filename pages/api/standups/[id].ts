import type { NextApiRequest, NextApiResponse } from 'next';
import prisma from '@/lib/db';
import { scheduleConfig, unscheduleConfig } from '@/lib/scheduler';
import { triggerStandupRun } from '@/lib/standup';
import { joinChannel } from '@/lib/slack';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query as { id: string };

  if (req.method === 'GET') {
    const standup = await prisma.standupConfig.findUnique({
      where: { id },
      include: {
        runs: {
          orderBy: { runAt: 'desc' },
          take: 10,
          include: { _count: { select: { responses: true } } },
        },
      },
    });
    if (!standup) return res.status(404).json({ error: 'Not found' });
    return res.json(standup);
  }

  if (req.method === 'PUT') {
    const { name, questions, schedule, channelId, channelName, participants, timezone, questionMode, active } = req.body;
    const standup = await prisma.standupConfig.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(questions && { questions: JSON.stringify(questions) }),
        ...(schedule && { schedule }),
        ...(channelId && { channelId }),
        ...(channelName && { channelName }),
        ...(participants && { participants: JSON.stringify(participants) }),
        ...(timezone && { timezone }),
        ...(questionMode && { questionMode }),
        ...(typeof active === 'boolean' && { active }),
      },
    });

    if (standup.active) {
      scheduleConfig(standup.id, standup.schedule, standup.name);
    } else {
      unscheduleConfig(standup.id);
    }

    if (channelId) await joinChannel(channelId);

    return res.json(standup);
  }

  if (req.method === 'DELETE') {
    unscheduleConfig(id);
    await prisma.standupConfig.delete({ where: { id } });
    return res.status(204).end();
  }

  // POST /api/standups/:id?action=trigger — manually trigger a run
  if (req.method === 'POST') {
    const { action } = req.query as { action?: string };
    if (action === 'trigger') {
      await triggerStandupRun(id);
      return res.json({ ok: true });
    }
  }

  return res.status(405).end();
}
