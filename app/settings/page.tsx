import { SettingsForm } from '@/components/settings-form';

export default function SettingsPage() {
  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-xl font-semibold">AI settings</h1>
      <p className="text-sm text-slate-600">
        Bring your own key for instant, live agent runs. The key is stored only in this browser&apos;s localStorage and the
        model is called directly from your browser; the tools and the guard run on this app&apos;s server, which never sees
        your key.
      </p>
      <SettingsForm />
      <p className="text-sm text-slate-600">
        Without a key, cases are answered on the author&apos;s shared key when it is available. That path queues and can take
        from seconds to minutes per case. If it is unavailable, you see a deterministic seeded result instead.
      </p>
    </div>
  );
}
