import cron from 'node-cron';
import prisma from './db';
import { triggerStandupRun } from './standup';

const scheduledJobs = new Map<string, cron.ScheduledTask>();

export async function initScheduler(): Promise<void> {
  console.log('[Scheduler] Initializing standup scheduler...');
  const configs = await prisma.standupConfig.findMany({ where: { active: true } });
  for (const config of configs) {
    scheduleConfig(config.id, config.schedule, config.name);
  }
  console.log(`[Scheduler] Loaded ${configs.length} standup schedule(s).`);
}

export function scheduleConfig(id: string, schedule: string, name: string): void {
  if (scheduledJobs.has(id)) {
    scheduledJobs.get(id)?.stop();
    scheduledJobs.delete(id);
  }
  if (!cron.validate(schedule)) {
    console.warn(`[Scheduler] Invalid cron expression for "${name}": ${schedule}`);
    return;
  }
  const task = cron.schedule(schedule, async () => {
    console.log(`[Scheduler] Triggering standup: ${name}`);
    try {
      await triggerStandupRun(id);
    } catch (err) {
      console.error(`[Scheduler] Error running standup ${name}:`, err);
    }
  });
  scheduledJobs.set(id, task);
  console.log(`[Scheduler] Scheduled "${name}" with cron: ${schedule}`);
}

export function unscheduleConfig(id: string): void {
  scheduledJobs.get(id)?.stop();
  scheduledJobs.delete(id);
}
