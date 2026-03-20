import { useEffect, useState } from 'react';
import Link from 'next/link';
import StatusBadge from '@/components/StatusBadge';

type StandupConfig = {
  id: string;
  name: string;
  schedule: string;
  channelName: string;
  active: boolean;
  _count: { runs: number };
};

type StandupRun = {
  id: string;
  configId: string;
  runAt: string;
  status: string;
  config: { name: string };
  _count: { responses: number };
};

export default function Dashboard() {
  const [standups, setStandups] = useState<StandupConfig[]>([]);
  const [recentRuns, setRecentRuns] = useState<StandupRun[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/standups').then((r) => r.json()),
      fetch('/api/runs').then((r) => r.json()),
    ]).then(([s, r]) => {
      setStandups(s);
      setRecentRuns(r);
      setLoading(false);
    });
  }, []);

  const activeCount = standups.filter((s) => s.active).length;
  const completedToday = recentRuns.filter(
    (r) => r.status === 'completed' && new Date(r.runAt).toDateString() === new Date().toDateString(),
  ).length;

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Your standup overview</p>
        </div>
        <Link
          href="/standups/new"
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          + New Standup
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Active Standups', value: activeCount, icon: '📋' },
          { label: 'Runs Today', value: completedToday, icon: '✅' },
          { label: 'Total Runs', value: recentRuns.length, icon: '📈' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between">
              <span className="text-2xl">{stat.icon}</span>
              <span className="text-3xl font-bold text-gray-900">{stat.value}</span>
            </div>
            <p className="text-gray-500 text-sm mt-2">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Standups list */}
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Standups</h2>
            <Link href="/standups" className="text-indigo-600 text-xs hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-gray-50">
            {loading ? (
              <div className="px-5 py-8 text-center text-gray-400 text-sm">Loading...</div>
            ) : standups.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <p className="text-gray-400 text-sm mb-3">No standups yet</p>
                <Link href="/standups/new" className="text-indigo-600 text-sm hover:underline">
                  Create your first standup →
                </Link>
              </div>
            ) : (
              standups.slice(0, 5).map((s) => (
                <Link
                  key={s.id}
                  href={`/standups/${s.id}`}
                  className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">{s.name}</p>
                    <p className="text-xs text-gray-400">#{s.channelName} · {s._count.runs} runs</p>
                  </div>
                  <StatusBadge status={s.active ? 'active' : 'inactive'} />
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Recent runs */}
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Recent Runs</h2>
          </div>
          <div className="divide-y divide-gray-50">
            {loading ? (
              <div className="px-5 py-8 text-center text-gray-400 text-sm">Loading...</div>
            ) : recentRuns.length === 0 ? (
              <div className="px-5 py-8 text-center text-gray-400 text-sm">No runs yet</div>
            ) : (
              recentRuns.slice(0, 6).map((run) => (
                <Link
                  key={run.id}
                  href={`/runs/${run.id}`}
                  className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">{run.config?.name}</p>
                    <p className="text-xs text-gray-400">
                      {new Date(run.runAt).toLocaleString()} · {run._count?.responses} responses
                    </p>
                  </div>
                  <StatusBadge status={run.status} />
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
