import type { NextApiRequest, NextApiResponse } from 'next';
import prisma from '@/lib/db';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end();

  const runs = await prisma.standupRun.findMany({
    orderBy: { runAt: 'desc' },
    take: 20,
    include: {
      config: { select: { name: true } },
      _count: { select: { responses: true } },
    },
  });

  return res.json(runs);
}
