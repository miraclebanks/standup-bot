import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import StatusBadge from '@/components/StatusBadge';

type Answer = { question: string; answer: string };

type StandupResponse = {
  id: string;
  userId: string;
  userName: string;
  answers: string;
  status: string;
  submittedAt: string | null;
};

type StandupRun = {
  id: string;
  runAt: string;
  status: string;
  config: { id: string; name: string };
  responses: StandupResponse[];
};

export default function RunDetailPage() {
  const router = useRouter();
  const { id } = router.query as { id: string };
  const [run, setRun] = useState<StandupRun | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/runs/${id}`)
      .then((r) => r.json())
      .then((data) => { setRun(data); setLoading(false); });
  }, [id]);

  if (loading) return <div className="text-center py-16 text-gray-400">Loading...</div>;
  if (!run) return <div className="text-center py-16 text-gray-400">Run not found.</div>;

  const completed = run.responses.filter((r) => r.status === 'completed');
  const pending = run.responses.filter((r) => r.status !== 'completed' && r.status !== 'skipped');
  const skipped = run.responses.filter((r) => r.status === 'skipped');

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-400 mb-1">
            <Link href="/standups" className="hover:text-gray-600">Standups</Link>
            <span>/</span>
            <Link href={`/standups/${run.config.id}`} className="hover:text-gray-600">{run.config.name}</Link>
            <span>/</span>
            <span>Run</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">
            {new Date(run.runAt).toLocaleDateString(undefined, {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </h1>
          <p className="text-gray-500 text-sm mt-1">{run.config.name}</p>
        </div>
        <StatusBadge status={run.status} />
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Responded', value: completed.length, color: 'text-green-600' },
          { label: 'Pending', value: pending.length, color: 'text-blue-600' },
          { label: 'Skipped', value: skipped.length, color: 'text-red-500' },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-5 text-center">
            <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-gray-500 text-sm mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Responses */}
      <div className="space-y-4">
        {run.responses.map((resp) => {
          const answers: Answer[] = (() => {
            try { return JSON.parse(resp.answers); } catch { return []; }
          })();

          return (
            <div key={resp.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-indigo-100 rounded-full flex items-center justify-center text-sm font-bold text-indigo-700">
                    {(resp.userName || resp.userId).charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{resp.userName || resp.userId}</p>
                    {resp.submittedAt && (
                      <p className="text-xs text-gray-400">
                        Submitted {new Date(resp.submittedAt).toLocaleTimeString()}
                      </p>
                    )}
                  </div>
                </div>
                <StatusBadge status={resp.status} />
              </div>

              {answers.length > 0 ? (
                <div className="space-y-3 pl-12">
                  {answers.map((a, i) => (
                    <div key={i}>
                      <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">
                        {a.question}
                      </p>
                      <p className="text-sm text-gray-800 bg-gray-50 rounded-lg px-3 py-2">
                        {a.answer}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-400 pl-12 italic">No response yet</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
