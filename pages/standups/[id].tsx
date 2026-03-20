import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import StatusBadge from '@/components/StatusBadge';
import { DAYS, buildCron, parseCron, formatSchedule, to12h, to24h } from '@/lib/format';

const TIMEZONES: { value: string; label: string }[] = [
  { value: 'America/New_York',    label: 'EST/EDT — New York'    },
  { value: 'America/Chicago',     label: 'CST/CDT — Chicago'     },
  { value: 'America/Denver',      label: 'MST/MDT — Denver'      },
  { value: 'America/Los_Angeles', label: 'PST/PDT — Los Angeles' },
  { value: 'America/Vancouver',   label: 'PST/PDT — Vancouver'   },
  { value: 'America/Toronto',     label: 'EST/EDT — Toronto'     },
  { value: 'Europe/London',       label: 'GMT/BST — London'      },
  { value: 'Europe/Paris',        label: 'CET/CEST — Paris'      },
  { value: 'Europe/Berlin',       label: 'CET/CEST — Berlin'     },
  { value: 'Asia/Tokyo',          label: 'JST — Tokyo'           },
  { value: 'Asia/Singapore',      label: 'SGT — Singapore'       },
  { value: 'Australia/Sydney',    label: 'AEST/AEDT — Sydney'    },
  { value: 'UTC',                 label: 'UTC'                   },
];

type SlackUser = { id: string; name: string };
type SlackChannel = { id: string; name: string };

type StandupConfig = {
  id: string;
  name: string;
  questions: string;
  schedule: string;
  channelId: string;
  channelName: string;
  participants: string;
  timezone: string;
  questionMode: string;
  active: boolean;
  runs: {
    id: string;
    runAt: string;
    status: string;
    _count: { responses: number };
  }[];
};

export default function StandupDetailPage() {
  const router = useRouter();
  const { id } = router.query as { id: string };
  const [standup, setStandup] = useState<StandupConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [users, setUsers] = useState<SlackUser[]>([]);
  const [channels, setChannels] = useState<SlackChannel[]>([]);

  // Edit state
  const [editName, setEditName] = useState('');
  const [editTime, setEditTime] = useState('09:00');
  const [editTimeInput, setEditTimeInput] = useState('9');
  const [editDays, setEditDays] = useState(['1', '2', '3', '4', '5']);
  const [editQuestions, setEditQuestions] = useState<string[]>([]);
  const [editChannelId, setEditChannelId] = useState('');
  const [participantSearch, setParticipantSearch] = useState('');
  const [importingChannel, setImportingChannel] = useState(false);
  const [editChannelName, setEditChannelName] = useState('');
  const [editParticipants, setEditParticipants] = useState<string[]>([]);
  const [editTimezone, setEditTimezone] = useState('America/New_York');
  const [editQuestionMode, setEditQuestionMode] = useState<'one_by_one' | 'all_at_once'>('one_by_one');
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/standups/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setStandup(data);
        setEditName(data.name);
        const { time, days } = parseCron(data.schedule);
        setEditTime(time);
        setEditTimeInput(to12h(time));
        setEditDays(days);
        setEditQuestions(JSON.parse(data.questions));
        setEditChannelId(data.channelId);
        setEditChannelName(data.channelName);
        setEditParticipants(JSON.parse(data.participants));
        setEditTimezone(data.timezone);
        setEditQuestionMode(data.questionMode as 'one_by_one' | 'all_at_once');
        setLoading(false);
      });
    fetch('/api/slack/users').then((r) => r.json()).then(setUsers).catch(() => {});
    fetch('/api/slack/channels').then((r) => r.json()).then(setChannels).catch(() => {});
  }, [id]);

  async function triggerNow() {
    setTriggering(true);
    await fetch(`/api/standups/${id}?action=trigger`, { method: 'POST' });
    setTriggering(false);
    alert('Standup triggered! Participants will receive DMs shortly.');
  }

  async function toggleActive() {
    if (!standup) return;
    const next = !standup.active;
    setStandup((prev) => prev ? { ...prev, active: next } : prev);
    await fetch(`/api/standups/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: next }),
    });
  }

  function handleChannelChange(cid: string) {
    const ch = channels.find((c) => c.id === cid);
    setEditChannelId(cid);
    setEditChannelName(ch?.name || cid);
  }

  async function saveEdit() {
    setSaving(true);
    try {
      const res = await fetch(`/api/standups/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName,
          schedule: buildCron(editTime, editDays),
          questions: editQuestions.filter(Boolean),
          channelId: editChannelId,
          channelName: editChannelName,
          participants: editParticipants,
          timezone: editTimezone,
          questionMode: editQuestionMode,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const updated = await res.json();
      setStandup((prev) => prev ? { ...prev, ...updated, questions: updated.questions, participants: updated.participants } : prev);
      setEditing(false);
    } catch (err) {
      console.error('Save failed:', err);
      alert('Failed to save. Check the console for details.');
    } finally {
      setSaving(false);
    }
  }

  function cancelEdit() {
    if (!standup) return;
    setEditName(standup.name);
    const { time, days } = parseCron(standup.schedule);
    setEditTime(time);
    setEditTimeInput(to12h(time));
    setEditDays(days);
    setEditQuestions(JSON.parse(standup.questions));
    setEditChannelId(standup.channelId);
    setEditChannelName(standup.channelName);
    setEditParticipants(JSON.parse(standup.participants));
    setEditTimezone(standup.timezone);
    setEditQuestionMode(standup.questionMode as 'one_by_one' | 'all_at_once');
    setEditing(false);
  }

  async function deleteStandup() {
    if (!confirm(`Delete "${standup?.name}"? This cannot be undone.`)) return;
    await fetch(`/api/standups/${id}`, { method: 'DELETE' });
    router.push('/standups');
  }

  if (loading) return <div className="text-center py-16 text-gray-400">Loading...</div>;
  if (!standup) return <div className="text-center py-16 text-gray-400">Standup not found.</div>;

  const questions: string[] = JSON.parse(standup.questions);
  const participantIds: string[] = JSON.parse(standup.participants);

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-400 mb-1">
            <Link href="/standups" className="hover:text-gray-600">Standups</Link>
            <span>/</span>
            <span>{standup.name}</span>
          </div>
          {editing ? (
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="text-2xl font-bold border-b border-indigo-400 focus:outline-none bg-transparent"
            />
          ) : (
            <h1 className="text-2xl font-bold text-gray-900">{standup.name}</h1>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={triggerNow}
            disabled={triggering}
            className="text-sm px-4 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            {triggering ? 'Sending...' : '▶ Run Now'}
          </button>
          {editing ? (
            <>
              <button
                onClick={saveEdit}
                disabled={saving}
                className="text-sm px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
              <button
                onClick={cancelEdit}
                className="text-sm px-4 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              onClick={() => setEditing(true)}
              className="text-sm px-4 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Edit
            </button>
          )}
          <button
            onClick={deleteStandup}
            className="text-sm px-4 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
          >
            Delete
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {/* Status toggle */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-400 mb-2">Status</p>
          <button
            onClick={toggleActive}
            className="flex items-center gap-2 group"
            title={standup.active ? 'Click to pause' : 'Click to activate'}
          >
            <div className={`relative w-10 h-6 rounded-full transition-colors ${standup.active ? 'bg-green-500' : 'bg-gray-300'}`}>
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${standup.active ? 'translate-x-5' : 'translate-x-1'}`} />
            </div>
            <span className={`text-sm font-medium ${standup.active ? 'text-green-700' : 'text-gray-500'}`}>
              {standup.active ? 'Active' : 'Paused'}
            </span>
          </button>
        </div>

        {/* Schedule */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-400 mb-1">Schedule</p>
          {editing ? (
            <div className="space-y-2">
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={editTimeInput}
                  onChange={(e) => setEditTimeInput(e.target.value)}
                  onBlur={(e) => {
                    const v = e.target.value.trim();
                    const isPM = parseInt(editTime.split(':')[0], 10) >= 12;
                    const normalized = to24h(v, isPM);
                    setEditTime(normalized);
                    setEditTimeInput(to12h(normalized));
                  }}
                  className="border border-gray-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-20"
                  placeholder="9"
                />
                {(['AM', 'PM'] as const).map((period) => {
                  const hour = parseInt(editTime.split(':')[0] || '9', 10);
                  const active = period === 'PM' ? hour >= 12 : hour < 12;
                  return (
                    <button
                      key={period}
                      type="button"
                      onClick={() => {
                        const [h, m] = editTime.split(':');
                        let hr = parseInt(h, 10);
                        if (period === 'PM' && hr < 12) hr += 12;
                        if (period === 'AM' && hr >= 12) hr -= 12;
                        const newTime = `${hr.toString().padStart(2, '0')}:${m}`;
                        setEditTime(newTime);
                        setEditTimeInput(to12h(newTime));
                      }}
                      className={`px-2 py-1 rounded text-xs font-medium border transition-colors ${
                        active ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-300 hover:border-indigo-400'
                      }`}
                    >
                      {period}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-1 flex-wrap">
                {DAYS.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() =>
                      setEditDays((prev) =>
                        prev.includes(d.value) ? prev.filter((x) => x !== d.value) : [...prev, d.value]
                      )
                    }
                    className={`px-2 py-1 rounded text-xs font-medium border transition-colors ${
                      editDays.includes(d.value) ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-300 hover:border-indigo-400'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm font-medium text-gray-900">{formatSchedule(standup.schedule)}</p>
          )}
          {editing ? (
            <select
              value={editTimezone}
              onChange={(e) => setEditTimezone(e.target.value)}
              className="mt-1 w-full border border-gray-300 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {TIMEZONES.map((tz) => (
                <option key={tz.value} value={tz.value}>{tz.label}</option>
              ))}
            </select>
          ) : (
            <p className="text-xs text-gray-400 mt-1">{TIMEZONES.find((tz) => tz.value === standup.timezone)?.label ?? standup.timezone}</p>
          )}
        </div>

        {/* Channel */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-400 mb-1">Posting Channel</p>
          {editing ? (
            <select
              value={editChannelId}
              onChange={(e) => handleChannelChange(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {channels.map((c) => (
                <option key={c.id} value={c.id}>#{c.name}</option>
              ))}
            </select>
          ) : (
            <p className="text-sm font-medium text-gray-900">#{standup.channelName}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 mb-6">
        {/* Questions */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900">Questions</h2>
            {editing && (
              <button
                type="button"
                onClick={() => setEditQuestions([...editQuestions, ''])}
                className="text-xs text-indigo-600 hover:underline"
              >
                + Add
              </button>
            )}
          </div>
          {editing ? (
            <div className="space-y-2">
              {editQuestions.map((q, i) => (
                <div
                  key={i}
                  draggable
                  onDragStart={() => setDragIndex(i)}
                  onDragOver={(e) => { e.preventDefault(); if (dragIndex !== null && dragIndex !== i) { const next = [...editQuestions]; const [item] = next.splice(dragIndex, 1); next.splice(i, 0, item); setEditQuestions(next); setDragIndex(i); } }}
                  onDragEnd={() => setDragIndex(null)}
                  className={`flex items-center gap-2 rounded-lg transition-opacity ${dragIndex === i ? 'opacity-40' : ''}`}
                >
                  <span className="cursor-grab text-gray-300 hover:text-gray-500 select-none px-0.5">⠿</span>
                  <span className="text-gray-400 text-sm w-5 text-right">{i + 1}.</span>
                  <input
                    type="text"
                    value={q}
                    onChange={(e) => {
                      const next = [...editQuestions];
                      next[i] = e.target.value;
                      setEditQuestions(next);
                    }}
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  {editQuestions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setEditQuestions(editQuestions.filter((_, idx) => idx !== i))}
                      className="text-gray-400 hover:text-red-500 transition-colors text-sm"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <ol className="space-y-2">
              {questions.map((q, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <span className="text-gray-400 flex-shrink-0">{i + 1}.</span>
                  <span className="text-gray-700">{q}</span>
                </li>
              ))}
            </ol>
          )}
          {editing && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-sm font-medium text-gray-700 mb-2">Response style</p>
              <div className="flex gap-2">
                {([
                  { value: 'one_by_one', label: 'One at a time', desc: 'Bot asks each question separately' },
                  { value: 'all_at_once', label: 'All at once', desc: 'All questions sent together, reply on separate lines' },
                ] as const).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setEditQuestionMode(opt.value)}
                    className={`flex-1 text-left px-3 py-2.5 rounded-lg border text-sm transition-colors ${
                      editQuestionMode === opt.value
                        ? 'border-indigo-400 bg-indigo-50 text-indigo-800'
                        : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <p className="font-medium">{opt.label}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Participants */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900">
              Participants ({editing ? editParticipants.length : participantIds.length})
            </h2>
            {editing && editChannelId && (
              <button
                type="button"
                disabled={importingChannel}
                onClick={async () => {
                  setImportingChannel(true);
                  const res = await fetch(`/api/slack/users?channelId=${editChannelId}`);
                  const members = await res.json();
                  setEditParticipants(members.map((u: { id: string }) => u.id));
                  setImportingChannel(false);
                }}
                className="text-xs text-indigo-600 hover:underline disabled:opacity-50"
              >
                {importingChannel ? 'Importing...' : `Import from #${editChannelName}`}
              </button>
            )}
          </div>
          {editing ? (
            <>
              <input
                type="text"
                value={participantSearch}
                onChange={(e) => setParticipantSearch(e.target.value)}
                placeholder="Search by name..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {users
                  .filter((u) => u.name?.toLowerCase().includes(participantSearch.toLowerCase()))
                  .map((u) => (
                    <label
                      key={u.id}
                      className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${
                        editParticipants.includes(u.id) ? 'border-indigo-300 bg-indigo-50' : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={editParticipants.includes(u.id)}
                        onChange={() =>
                          setEditParticipants((prev) =>
                            prev.includes(u.id) ? prev.filter((p) => p !== u.id) : [...prev, u.id]
                          )
                        }
                        className="rounded text-indigo-600"
                      />
                      <span className="text-sm text-gray-700">{u.name}</span>
                    </label>
                  ))}
              </div>
            </>
          ) : (
            <div className="flex flex-wrap gap-2">
              {participantIds.map((uid) => {
                const user = users.find((u) => u.id === uid);
                return (
                  <span key={uid} className="bg-gray-100 text-gray-700 text-xs px-2.5 py-1 rounded-full font-medium">
                    {user ? user.name : uid}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Run history */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Run History</h2>
        </div>
        {standup.runs.length === 0 ? (
          <div className="px-5 py-8 text-center text-gray-400 text-sm">
            No runs yet. Click &quot;Run Now&quot; to trigger the first standup.
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {standup.runs.map((run) => (
              <Link
                key={run.id}
                href={`/runs/${run.id}`}
                className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {new Date(run.runAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                  </p>
                  <p className="text-xs text-gray-400">{run._count.responses} responses</p>
                </div>
                <StatusBadge status={run.status} />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
