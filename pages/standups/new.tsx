import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { DAYS, buildCron, to12h, to24h } from '@/lib/format';

type SlackUser = { id: string; name: string; avatar?: string };
type SlackChannel = { id: string; name: string };

const TIMEZONES: { value: string; label: string }[] = [
  { value: 'America/New_York',    label: 'EST/EDT — New York'      },
  { value: 'America/Chicago',     label: 'CST/CDT — Chicago'       },
  { value: 'America/Denver',      label: 'MST/MDT — Denver'        },
  { value: 'America/Los_Angeles', label: 'PST/PDT — Los Angeles'   },
  { value: 'America/Vancouver',   label: 'PST/PDT — Vancouver'     },
  { value: 'America/Toronto',     label: 'EST/EDT — Toronto'       },
  { value: 'Europe/London',       label: 'GMT/BST — London'        },
  { value: 'Europe/Paris',        label: 'CET/CEST — Paris'        },
  { value: 'Europe/Berlin',       label: 'CET/CEST — Berlin'       },
  { value: 'Asia/Tokyo',          label: 'JST — Tokyo'             },
  { value: 'Asia/Singapore',      label: 'SGT — Singapore'         },
  { value: 'Australia/Sydney',    label: 'AEST/AEDT — Sydney'      },
  { value: 'UTC',                 label: 'UTC'                     },
];

const DEFAULT_QUESTIONS = [
  'What did you work on yesterday?',
  'What are you working on today?',
  'Any blockers or impediments?',
];

export default function NewStandupPage() {
  const router = useRouter();
  const [users, setUsers] = useState<SlackUser[]>([]);
  const [channels, setChannels] = useState<SlackChannel[]>([]);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('Daily Standup');
  const [questions, setQuestions] = useState<string[]>(DEFAULT_QUESTIONS);
  const [scheduleTime, setScheduleTime] = useState('09:00');
  const [timeInput, setTimeInput] = useState('9');
  const [scheduleDays, setScheduleDays] = useState(['1', '2', '3', '4', '5']);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [channelId, setChannelId] = useState('');
  const [channelName, setChannelName] = useState('');
  const [participants, setParticipants] = useState<string[]>([]);
  const [questionMode, setQuestionMode] = useState<'one_by_one' | 'all_at_once'>('one_by_one');
  const [participantSearch, setParticipantSearch] = useState('');
  const [importingChannel, setImportingChannel] = useState(false);
  const [timezone, setTimezone] = useState('America/New_York');

  useEffect(() => {
    fetch('/api/slack/users').then((r) => r.json()).then(setUsers).catch(() => setUsers([]));
    fetch('/api/slack/channels').then((r) => r.json()).then(setChannels).catch(() => setChannels([]));
  }, []);

  function addQuestion() {
    setQuestions([...questions, '']);
  }

  function updateQuestion(i: number, val: string) {
    const next = [...questions];
    next[i] = val;
    setQuestions(next);
  }

  function removeQuestion(i: number) {
    setQuestions(questions.filter((_, idx) => idx !== i));
  }

  function moveQuestion(fromIndex: number, toIndex: number) {
    const next = [...questions];
    const [item] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, item);
    setQuestions(next);
  }

  function toggleParticipant(id: string) {
    setParticipants((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    );
  }

  function handleChannelChange(id: string) {
    const ch = channels.find((c) => c.id === id);
    setChannelId(id);
    setChannelName(ch?.name || id);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !channelId || !participants.length || !questions.filter(Boolean).length) {
      alert('Please fill in all required fields and select at least one participant.');
      return;
    }
    setSaving(true);
    const res = await fetch('/api/standups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        questions: questions.filter(Boolean),
        questionMode,
        schedule: buildCron(scheduleTime, scheduleDays),
        channelId,
        channelName,
        participants,
        timezone,
      }),
    });
    if (res.ok) {
      router.push('/standups');
    } else {
      alert('Failed to create standup');
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">New Standup</h1>
        <p className="text-gray-500 text-sm mt-1">Set up a recurring standup for your team</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic info */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="font-semibold text-gray-900">Basic Info</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Standup Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="e.g. Engineering Daily Standup"
              required
            />
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Schedule *</label>
              <div className="flex items-center gap-3 flex-wrap">
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Time</label>
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={timeInput}
                      onChange={(e) => setTimeInput(e.target.value)}
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        const isPM = parseInt(scheduleTime.split(':')[0], 10) >= 12;
                        const normalized = to24h(v, isPM);
                        setScheduleTime(normalized);
                        setTimeInput(to12h(normalized));
                      }}
                      className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-20"
                      placeholder="9"
                      required
                    />
                    {(['AM', 'PM'] as const).map((period) => {
                      const hour = parseInt(scheduleTime.split(':')[0] || '9', 10);
                      const active = period === 'PM' ? hour >= 12 : hour < 12;
                      return (
                        <button
                          key={period}
                          type="button"
                          onClick={() => {
                            const [h, m] = scheduleTime.split(':');
                            let hr = parseInt(h, 10);
                            if (period === 'PM' && hr < 12) hr += 12;
                            if (period === 'AM' && hr >= 12) hr -= 12;
                            const newTime = `${hr.toString().padStart(2, '0')}:${m}`;
                            setScheduleTime(newTime);
                            setTimeInput(to12h(newTime));
                          }}
                          className={`px-2 py-2 rounded-md text-xs font-medium border transition-colors ${
                            active
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-white text-gray-600 border-gray-300 hover:border-indigo-400'
                          }`}
                        >
                          {period}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Days</label>
                  <div className="flex gap-1">
                    {DAYS.map((d) => (
                      <button
                        key={d.value}
                        type="button"
                        onClick={() =>
                          setScheduleDays((prev) =>
                            prev.includes(d.value)
                              ? prev.filter((x) => x !== d.value)
                              : [...prev, d.value]
                          )
                        }
                        className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                          scheduleDays.includes(d.value)
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-gray-600 border-gray-300 hover:border-indigo-400'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Timezone</label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Post results to channel *
            </label>
            <select
              value={channelId}
              onChange={(e) => handleChannelChange(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            >
              <option value="">Select a channel...</option>
              {channels.map((c) => (
                <option key={c.id} value={c.id}>
                  #{c.name}
                </option>
              ))}
            </select>
            {channels.length === 0 && (
              <p className="text-xs text-yellow-600 mt-1">
                ⚠ No channels loaded. Check your SLACK_BOT_TOKEN and bot permissions.
              </p>
            )}
          </div>
        </div>

        {/* Questions */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Questions</h2>
            <button
              type="button"
              onClick={addQuestion}
              className="text-xs text-indigo-600 hover:underline"
            >
              + Add question
            </button>
          </div>
          <div className="space-y-2">
            {questions.map((q, i) => (
              <div
                key={i}
                draggable
                onDragStart={() => setDragIndex(i)}
                onDragOver={(e) => { e.preventDefault(); if (dragIndex !== null && dragIndex !== i) { moveQuestion(dragIndex, i); setDragIndex(i); } }}
                onDragEnd={() => setDragIndex(null)}
                className={`flex items-center gap-2 rounded-lg transition-opacity ${dragIndex === i ? 'opacity-40' : ''}`}
              >
                <span className="cursor-grab text-gray-300 hover:text-gray-500 select-none px-0.5">⠿</span>
                <span className="text-gray-400 text-sm w-5 text-right">{i + 1}.</span>
                <input
                  type="text"
                  value={q}
                  onChange={(e) => updateQuestion(i, e.target.value)}
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder={`Question ${i + 1}`}
                />
                {questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeQuestion(i)}
                    className="text-gray-400 hover:text-red-500 transition-colors text-sm"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-sm font-medium text-gray-700 mb-2">Response style</p>
            <div className="flex gap-2">
              {([
                { value: 'one_by_one', label: 'One question at a time', desc: 'Bot asks each question separately' },
                { value: 'all_at_once', label: 'All at once', desc: 'All questions sent together, reply on separate lines' },
              ] as const).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setQuestionMode(opt.value)}
                  className={`flex-1 text-left px-3 py-2.5 rounded-lg border text-sm transition-colors ${
                    questionMode === opt.value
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
        </div>

        {/* Participants */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900">
              Participants
              {participants.length > 0 && (
                <span className="ml-2 text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
                  {participants.length} selected
                </span>
              )}
            </h2>
            {channelId && (
              <button
                type="button"
                disabled={importingChannel}
                onClick={async () => {
                  setImportingChannel(true);
                  const res = await fetch(`/api/slack/users?channelId=${channelId}`);
                  const members = await res.json();
                  setParticipants(members.map((u: { id: string }) => u.id));
                  setImportingChannel(false);
                }}
                className="text-xs text-indigo-600 hover:underline disabled:opacity-50"
              >
                {importingChannel ? 'Importing...' : `Import from #${channelName}`}
              </button>
            )}
          </div>
          <input
            type="text"
            value={participantSearch}
            onChange={(e) => setParticipantSearch(e.target.value)}
            placeholder="Search by name..."
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {users.length === 0 ? (
            <p className="text-sm text-yellow-600">
              ⚠ No users loaded. Check your SLACK_BOT_TOKEN.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto">
              {users
                .filter((u) => u.name?.toLowerCase().includes(participantSearch.toLowerCase()))
                .map((u) => (
                  <label
                    key={u.id}
                    className={`flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                      participants.includes(u.id)
                        ? 'border-indigo-300 bg-indigo-50'
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={participants.includes(u.id)}
                      onChange={() => toggleParticipant(u.id)}
                      className="rounded text-indigo-600"
                    />
                    {u.avatar && (
                      <img src={u.avatar} alt="" className="w-6 h-6 rounded-full" />
                    )}
                    <span className="text-sm text-gray-700">{u.name}</span>
                  </label>
                ))}
            </div>
          )}
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => router.push('/standups')}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="bg-indigo-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50"
          >
            {saving ? 'Creating...' : 'Create Standup'}
          </button>
        </div>
      </form>
    </div>
  );
}
