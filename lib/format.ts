export const DAYS = [
  { label: 'Mon', value: '1' },
  { label: 'Tue', value: '2' },
  { label: 'Wed', value: '3' },
  { label: 'Thu', value: '4' },
  { label: 'Fri', value: '5' },
  { label: 'Sat', value: '6' },
  { label: 'Sun', value: '0' },
];

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function buildCron(time: string, days: string[]): string {
  const [h, m] = time.split(':');
  const sorted = [...days].sort((a, b) => Number(a) - Number(b));
  return `${parseInt(m, 10)} ${parseInt(h, 10)} * * ${sorted.length ? sorted.join(',') : '*'}`;
}

export function to12h(time24: string): string {
  const [h, m] = time24.split(':');
  let hour = parseInt(h, 10);
  if (hour === 0) hour = 12;
  else if (hour > 12) hour -= 12;
  return m === '00' ? `${hour}` : `${hour}:${m}`;
}

export function to24h(display: string, isPM: boolean): string {
  const parts = display.split(':');
  let hour = parseInt(parts[0], 10);
  if (isNaN(hour)) hour = 9;
  const min = parseInt(parts[1] || '0', 10);
  if (hour === 12) hour = isPM ? 12 : 0;
  else if (isPM) hour += 12;
  return `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
}

export function parseCron(cron: string): { time: string; days: string[] } {
  const parts = cron.trim().split(/\s+/);
  if (parts.length !== 5) return { time: '09:00', days: ['1', '2', '3', '4', '5'] };
  const [minute, hour, , , daysPart] = parts;
  const h = parseInt(hour, 10).toString().padStart(2, '0');
  const m = parseInt(minute, 10).toString().padStart(2, '0');
  const days = daysPart === '*' ? ['0', '1', '2', '3', '4', '5', '6'] : daysPart.split(',');
  return { time: `${h}:${m}`, days };
}

export function formatSchedule(cron: string): string {
  const parts = cron.trim().split(/\s+/);
  if (parts.length !== 5) return cron;
  const [minute, hour, , , daysPart] = parts;
  const h = parseInt(hour, 10);
  const m = parseInt(minute, 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const displayHour = h % 12 === 0 ? 12 : h % 12;
  const timeStr = `${displayHour}:${m.toString().padStart(2, '0')} ${ampm}`;
  let daysStr: string;
  if (daysPart === '*') {
    daysStr = 'Every day';
  } else {
    const days = daysPart.split(',').map(Number).sort((a, b) => a - b);
    const key = days.join(',');
    if (key === '1,2,3,4,5') daysStr = 'Mon–Fri';
    else if (key === '0,6') daysStr = 'Weekends';
    else if (key === '0,1,2,3,4,5,6') daysStr = 'Every day';
    else daysStr = days.map((d) => DAY_NAMES[d]).join(', ');
  }
  return `${daysStr} at ${timeStr}`;
}
