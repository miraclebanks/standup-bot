import { useState } from 'react';
import Link from 'next/link';

export default function SetupPage() {
  const [backendOpen, setBackendOpen] = useState(false);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Setup Guide</h1>
        <p className="text-gray-500 text-sm mt-1">Everything you need to get up and running</p>
      </div>

      <div className="space-y-6">

        {/* Backend Bot Configuration — collapsible */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <button
            onClick={() => setBackendOpen((o) => !o)}
            className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gray-800 text-white rounded-lg flex items-center justify-center text-sm">
                ⚙
              </div>
              <div>
                <p className="font-semibold text-gray-900">Backend Bot Configuration</p>
                <p className="text-xs text-gray-500">Slack app creation, tokens, ngrok, environment setup</p>
              </div>
            </div>
            <span className="text-gray-400 text-lg">{backendOpen ? '▲' : '▼'}</span>
          </button>

          {backendOpen && (
            <div className="px-6 pb-6 space-y-6 border-t border-gray-100 pt-6">
              <Step number={1} title="Create a Slack App">
                <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
                  <li>Go to <strong>api.slack.com/apps</strong> and click <em>Create New App</em></li>
                  <li>Choose <em>From scratch</em>, give it a name (e.g. &quot;Standup Bot&quot;), select your workspace</li>
                  <li>Under <strong>OAuth &amp; Permissions → Scopes → Bot Token Scopes</strong>, add:</li>
                </ol>
                <div className="mt-3 flex flex-wrap gap-2">
                  {['chat:write', 'im:write', 'im:read', 'im:history', 'users:read', 'channels:read', 'groups:read'].map((s) => (
                    <code key={s} className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-xs">{s}</code>
                  ))}
                </div>
                <p className="text-sm text-gray-700 mt-3">
                  4. Click <em>Install to Workspace</em> — copy the <strong>Bot User OAuth Token</strong> (starts with <code className="bg-gray-100 px-1 rounded">xoxb-</code>)
                </p>
              </Step>

              <Step number={2} title="Enable Events API">
                <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
                  <li>In your Slack App settings, go to <strong>Event Subscriptions</strong></li>
                  <li>Toggle <em>Enable Events</em> to ON</li>
                  <li>Under <strong>App Home → Show Tabs</strong>, enable the <em>Messages Tab</em> and check <em>Allow users to send messages</em></li>
                  <li>Set Request URL to: <code className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-xs">https://your-domain.com/api/slack/events</code></li>
                  <li>For local dev, use ngrok: <code className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-xs">ngrok http 3001</code></li>
                  <li>Under <em>Subscribe to bot events</em>, add: <code className="bg-gray-100 px-1 rounded text-xs">message.im</code></li>
                  <li>Reinstall the app to your workspace after saving</li>
                </ol>
              </Step>

              <Step number={3} title="Configure Environment Variables">
                <p className="text-sm text-gray-700 mb-3">
                  Copy <code className="bg-gray-100 px-1 rounded text-xs">.env.local.example</code> to <code className="bg-gray-100 px-1 rounded text-xs">.env.local</code> and <code className="bg-gray-100 px-1 rounded text-xs">.env</code>, then fill in:
                </p>
                <pre className="bg-gray-900 text-green-400 rounded-xl p-4 text-xs overflow-x-auto">
{`SLACK_BOT_TOKEN=xoxb-your-bot-token-here
SLACK_SIGNING_SECRET=your-signing-secret-here
DATABASE_URL="file:./prisma/standup.db"
PORT=3001`}
                </pre>
                <p className="text-xs text-gray-400 mt-2">
                  Signing Secret is under <em>Basic Information → App Credentials → Signing Secret</em>
                </p>
              </Step>

              <Step number={4} title="Install &amp; Run">
                <pre className="bg-gray-900 text-green-400 rounded-xl p-4 text-xs overflow-x-auto">
{`npm install
npm run db:migrate   # Create SQLite DB
npm run dev          # Start on http://localhost:3001`}
                </pre>
              </Step>
            </div>
          )}
        </div>

        {/* App Guide */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 bg-indigo-600 text-white rounded-lg flex items-center justify-center text-sm">
              📋
            </div>
            <div>
              <p className="font-semibold text-gray-900">Using the App</p>
              <p className="text-xs text-gray-500">How to create and manage standups</p>
            </div>
          </div>

          <div className="space-y-6">
            <GuideStep title="Creating a Standup">
              <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
                <li>Click <strong>+ New Standup</strong> from the <Link href="/standups" className="text-indigo-600 hover:underline">Standups</Link> page</li>
                <li>Give it a name (e.g. &quot;Engineering Daily&quot;)</li>
                <li>Set a <strong>time</strong> — type a number like <code className="bg-gray-100 px-1 rounded">9</code> and select AM or PM, then pick the days it runs</li>
                <li>Choose a <strong>Timezone</strong></li>
                <li>Select the <strong>Posting Channel</strong> — where the summary gets posted after everyone responds. The bot will automatically join public channels. For private channels, manually invite it with <code className="bg-gray-100 px-1 rounded">/invite @botname</code></li>
                <li>Edit or add <strong>Questions</strong> your team will be asked</li>
                <li>Pick <strong>Participants</strong> — search by name, or click <em>Import from #channel</em> to pull everyone from the posting channel automatically</li>
                <li>Click <strong>Create Standup</strong></li>
              </ol>
            </GuideStep>

            <GuideStep title="Editing a Standup">
              <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
                <li>Open a standup from the <Link href="/standups" className="text-indigo-600 hover:underline">Standups</Link> list</li>
                <li>Click <strong>Edit</strong> in the top right</li>
                <li>You can change the name, schedule, posting channel, questions, and participants</li>
                <li>Click <strong>Save</strong> — the scheduler updates immediately</li>
              </ol>
            </GuideStep>

            <GuideStep title="Pausing &amp; Resuming">
              <p className="text-sm text-gray-700">
                On the standup detail page, use the <strong>toggle switch</strong> next to Status to instantly pause or resume a standup. No edit mode needed — it saves immediately.
              </p>
            </GuideStep>

            <GuideStep title="Running a Standup Manually">
              <p className="text-sm text-gray-700">
                Click <strong>▶ Run Now</strong> on either the standups list or the detail page to trigger an immediate run. Each participant will receive a Slack DM with the first question. Their replies are collected and posted as a summary to the posting channel once everyone responds.
              </p>
            </GuideStep>

            <GuideStep title="How Participants Respond">
              <p className="text-sm text-gray-700">
                When a standup runs, the bot DMs each participant one question at a time. They reply in Slack and the bot asks the next question. Once all questions are answered, their response is saved. When all participants have responded (or timed out), the full summary is posted to the channel.
              </p>
            </GuideStep>

            <GuideStep title="Viewing Run History">
              <p className="text-sm text-gray-700">
                Open a standup and scroll down to <strong>Run History</strong> to see past runs. Click any run to see individual responses, including what each participant answered.
              </p>
            </GuideStep>
          </div>
        </div>

      </div>
    </div>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <div className="border border-gray-100 rounded-lg p-4">
      <div className="flex items-start gap-3">
        <div className="w-6 h-6 bg-gray-800 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
          {number}
        </div>
        <div className="flex-1">
          <h3 className="font-medium text-gray-900 mb-2">{title}</h3>
          {children}
        </div>
      </div>
    </div>
  );
}

function GuideStep({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-l-2 border-indigo-100 pl-4">
      <h3 className="font-medium text-gray-900 mb-2">{title}</h3>
      {children}
    </div>
  );
}
