import type { NextApiRequest, NextApiResponse } from 'next';
import prisma from '@/lib/db';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query as { id: string };

  if (req.method === 'GET') {
    const run = await prisma.standupRun.findUnique({
      where: { id },
      include: {
        config: true,
        responses: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!run) return res.status(404).json({ error: 'Not found' });
    return res.json(run);
  }

  return res.status(405).end();
}
