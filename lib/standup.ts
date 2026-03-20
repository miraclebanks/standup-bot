import prisma from './db';
import { sendDM, postSummary, getUserName } from './slack';
import type { KnownBlock } from '@slack/web-api';

type Answer = { question: string; answer: string };

/**
 * Kick off a standup run for a given config.
 * Creates a StandupRun + one StandupResponse per participant, then DMs each.
 */
export async function triggerStandupRun(configId: string): Promise<void> {
  const config = await prisma.standupConfig.findUnique({ where: { id: configId } });
  if (!config || !config.active) return;

  const participants: string[] = JSON.parse(config.participants);
  const questions: string[] = JSON.parse(config.questions);
  if (!participants.length || !questions.length) return;

  const run = await prisma.standupRun.create({
    data: { configId, status: 'running' },
  });

  for (const userId of participants) {
    const userName = await getUserName(userId);
    await prisma.standupResponse.create({
      data: { runId: run.id, userId, userName, status: 'pending', answers: '[]' },
    });

    try {
      await sendDM(userId, `👋 Hey ${userName}! Time for your *${config.name}* standup.\n\n*${questions[0]}*`);
      await prisma.standupResponse.updateMany({
        where: { runId: run.id, userId },
        data: { status: 'in_progress' },
      });
    } catch (err) {
      console.error(`Failed to DM user ${userId}:`, err);
      await prisma.standupResponse.updateMany({
        where: { runId: run.id, userId },
        data: { status: 'skipped' },
      });
    }
  }
}

/**
 * Handle an incoming DM message from a Slack user.
 * Finds their in-progress response, saves the answer, and sends the next question
 * or posts the summary if all questions are answered.
 */
export async function handleUserReply(userId: string, text: string): Promise<void> {
  const response = await prisma.standupResponse.findFirst({
    where: { userId, status: 'in_progress' },
    orderBy: { createdAt: 'desc' },
    include: { run: { include: { config: true } } },
  });

  if (!response) return; // no active standup for this user

  const questions: string[] = JSON.parse(response.run.config.questions);
  const answers: Answer[] = JSON.parse(response.answers);

  answers.push({ question: questions[answers.length], answer: text });

  if (answers.length < questions.length) {
    // More questions remain
    await prisma.standupResponse.update({
      where: { id: response.id },
      data: { answers: JSON.stringify(answers) },
    });
    const nextQ = questions[answers.length];
    await sendDM(userId, `*${nextQ}*`);
  } else {
    // All questions answered
    await prisma.standupResponse.update({
      where: { id: response.id },
      data: {
        answers: JSON.stringify(answers),
        status: 'completed',
        submittedAt: new Date(),
      },
    });
    await sendDM(userId, '✅ Thanks! Your standup has been submitted.');
    await maybePostSummary(response.runId);
  }
}

/**
 * After each response completes, check if the whole run is done and post summary.
 */
async function maybePostSummary(runId: string): Promise<void> {
  const run = await prisma.standupRun.findUnique({
    where: { id: runId },
    include: {
      responses: true,
      config: true,
    },
  });
  if (!run) return;

  const pending = run.responses.filter((r) => r.status === 'in_progress' || r.status === 'pending');
  if (pending.length > 0) return; // others still in progress

  // All done — post summary
  await prisma.standupRun.update({
    where: { id: runId },
    data: { status: 'completed' },
  });

  await postStandupSummary(run);
}

async function postStandupSummary(run: {
  id: string;
  config: { channelId: string; name: string };
  responses: {
    userId: string;
    userName: string;
    answers: string;
    status: string;
  }[];
}): Promise<void> {
  const completed = run.responses.filter((r) => r.status === 'completed');
  const skipped = run.responses.filter((r) => r.status === 'skipped');

  const blocks: KnownBlock[] = [
    {
      type: 'header',
      text: { type: 'plain_text', text: `📋 ${run.config.name} — Standup Summary` },
    },
    { type: 'divider' },
  ];

  for (const resp of completed) {
    const answers: Answer[] = JSON.parse(resp.answers);
    const answerText = answers.map((a) => `*${a.question}*\n${a.answer}`).join('\n\n');
    blocks.push({
      type: 'section',
      text: { type: 'mrkdwn', text: `*<@${resp.userId}>*\n${answerText}` },
    });
    blocks.push({ type: 'divider' });
  }

  if (skipped.length > 0) {
    const skippedNames = skipped.map((r) => `<@${r.userId}>`).join(', ');
    blocks.push({
      type: 'context',
      elements: [{ type: 'mrkdwn', text: `⚠️ No response from: ${skippedNames}` }],
    });
  }

  const text = `${run.config.name} standup summary — ${completed.length} responses`;
  await postSummary(run.config.channelId, blocks, text);
}
