import { WebClient, type KnownBlock } from '@slack/web-api';
import crypto from 'crypto';

export const slack = new WebClient(process.env.SLACK_BOT_TOKEN);

/**
 * Verify that a Slack request came from Slack by checking the signature.
 */
export function verifySlackSignature(
  signingSecret: string,
  rawBody: string,
  timestamp: string,
  signature: string,
): boolean {
  const fiveMinutes = 5 * 60;
  if (Math.abs(Date.now() / 1000 - parseInt(timestamp)) > fiveMinutes) {
    return false;
  }
  const sigBaseString = `v0:${timestamp}:${rawBody}`;
  const mySignature =
    'v0=' +
    crypto
      .createHmac('sha256', signingSecret)
      .update(sigBaseString, 'utf8')
      .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(mySignature, 'utf8'),
    Buffer.from(signature, 'utf8'),
  );
}

/**
 * Open a DM channel with a user and send them a message.
 */
export async function sendDM(userId: string, text: string): Promise<void> {
  const { channel } = await slack.conversations.open({ users: userId });
  if (!channel?.id) throw new Error(`Could not open DM with user ${userId}`);
  await slack.chat.postMessage({ channel: channel.id, text });
}

/**
 * Post a standup summary to a public/private channel.
 */
export async function postSummary(
  channelId: string,
  blocks: KnownBlock[],
  text: string,
): Promise<void> {
  await slack.chat.postMessage({ channel: channelId, blocks, text });
}

/**
 * Join a channel so the bot can post to it.
 */
export async function joinChannel(channelId: string): Promise<void> {
  try {
    await slack.conversations.join({ channel: channelId });
  } catch {
    // Already a member or private channel — ignore
  }
}

/**
 * Look up a Slack user's display name.
 */
export async function getUserName(userId: string): Promise<string> {
  try {
    const { user } = await slack.users.info({ user: userId });
    return (
      user?.profile?.display_name ||
      user?.profile?.real_name ||
      user?.name ||
      userId
    );
  } catch {
    return userId;
  }
}
