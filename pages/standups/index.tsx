import { useEffect, useState } from 'react';
import Link from 'next/link';
import StatusBadge from '@/components/StatusBadge';
import { formatSchedule } from '@/lib/format';
import { useToast } from '@/lib/toast';

type StandupConfig = {
  id: string;
  name: string;
  schedule: string;
  channelName: string;
  active: boolean;
  timezone: string;
  _count: { runs: number };
};

export default function StandupsPage() {
  const [standups, setStandups] = useState<StandupConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/standups')
      .then((r) => r.json())
      .then((data) => { setStandups(data); setLoading(false); });
  }, []);

  async function toggleActive(id: string, current: boolean) {
    await fetch(`/api/standups/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !current }),
    });
    setStandups((prev) =>
      prev.map((s) => (s.id === id ? { ...s, active: !current } : s)),
    );
  }

  async function triggerNow(id: string) {
    setTriggering(id);
    await fetch(`/api/standups/${id}?action=trigger`, { method: 'POST' });
    setTriggering(null);
    alert('Standup triggered! Check your Slack DMs.');
  }

  async function deleteStandup(id: string, name: string) {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    await fetch(`/api/standups/${id}`, { method: 'DELETE' });
    setStandups((prev) => prev.filter((s) => s.id !== id));
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Standups</h1>
          <p className="text-gray-500 text-sm mt-1">Manage your standup workflows</p>
        </div>
        <Link
          href="/standups/new"
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          + New Standup
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">Loading...</div>
      ) : standups.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
          <p className="text-4xl mb-4">🤖</p>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">No standups yet</h2>
          <p className="text-gray-500 text-sm mb-6">Create your first standup to get started</p>
          <Link
            href="/standups/new"
            className="bg-indigo-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
          >
            Create Standup
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {standups.map((s) => (
            <div
              key={s.id}
              className="bg-white rounded-xl border border-gray-200 p-5 flex items-center justify-between"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center text-xl">
                  📋
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-gray-900">{s.name}</h3>
                    <StatusBadge status={s.active ? 'active' : 'inactive'} />
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5">
                    #{s.channelName} · {formatSchedule(s.schedule)} · {s.timezone} · {s._count.runs} runs
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => triggerNow(s.id)}
                  disabled={triggering === s.id}
                  className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  {triggering === s.id ? 'Sending...' : '▶ Run Now'}
                </button>
                <button
                  onClick={() => toggleActive(s.id, s.active)}
                  className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                    s.active
                      ? 'border-gray-200 text-gray-600 hover:bg-gray-50'
                      : 'border-green-200 text-green-700 hover:bg-green-50'
                  }`}
                >
                  {s.active ? 'Pause' : 'Resume'}
                </button>
                <Link
                  href={`/standups/${s.id}`}
                  className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Edit
                </Link>
                <button
                  onClick={() => deleteStandup(s.id, s.name)}
                  className="text-xs px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
