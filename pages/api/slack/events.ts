import type { NextApiRequest, NextApiResponse } from 'next';
import { verifySlackSignature } from '@/lib/slack';
import { handleUserReply } from '@/lib/standup';

export const config = { api: { bodyParser: false } };

async function getRawBody(req: NextApiRequest): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  const rawBody = await getRawBody(req);
  const signingSecret = process.env.SLACK_SIGNING_SECRET!;
  const timestamp = req.headers['x-slack-request-timestamp'] as string;
  const signature = req.headers['x-slack-signature'] as string;

  if (!verifySlackSignature(signingSecret, rawBody, timestamp, signature)) {
    return res.status(401).json({ error: 'Invalid signature' });
  }

  const body = JSON.parse(rawBody);

  // Handle Slack URL verification challenge
  if (body.type === 'url_verification') {
    return res.json({ challenge: body.challenge });
  }

  const event = body.event;
  if (!event) return res.status(200).end();

  // Only handle direct messages (not from bots)
  if (event.type === 'message' && event.channel_type === 'im' && !event.bot_id && !event.subtype) {
    // Respond to Slack immediately, process async
    res.status(200).end();
    await handleUserReply(event.user, event.text);
    return;
  }

  return res.status(200).end();
}
