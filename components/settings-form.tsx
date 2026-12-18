'use client';
import { useEffect, useState } from 'react';
import { clearByok, loadByok, PROVIDERS, saveByok, type Provider } from '@/lib/llm';
import { Button } from './ui';

export function SettingsForm() {
  const [provider, setProvider] = useState<Provider>('anthropic');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState(PROVIDERS[0].models[0]);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const b = loadByok();
    if (b && b.provider !== 'mock') { setProvider(b.provider); setApiKey(b.apiKey); setModel(b.model); }
  }, []);

  const p = PROVIDERS.find((x) => x.id === provider)!;
  const field = 'mt-1 block w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm';
  const changed = () => window.dispatchEvent(new Event('byok-changed'));

  return (
    <form
      className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
      onSubmit={(e) => {
        e.preventDefault();
        if (!apiKey.trim()) { setMsg('Paste a key first.'); return; }
        saveByok({ provider, apiKey: apiKey.trim(), model });
        setMsg('Saved in this browser only.');
        changed();
      }}
    >
      <label className="block text-sm font-medium">Provider
        <select className={field} value={provider} onChange={(e) => {
          const next = PROVIDERS.find((x) => x.id === e.target.value)!;
          setProvider(next.id); setModel(next.models[0]); setMsg(null);
        }}>
          {PROVIDERS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
        </select>
      </label>
      <label className="block text-sm font-medium">{p.label} API key
        <input className={field} type="password" autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder={provider === 'anthropic' ? 'sk-ant-…' : provider === 'openai' ? 'sk-…' : 'AIza…'} />
      </label>
      <label className="block text-sm font-medium">Model
        <select className={field} value={model} onChange={(e) => setModel(e.target.value)}>
          {p.models.map((m, i) => <option key={m} value={m}>{m}{i === 0 ? ' (default)' : ''}</option>)}
        </select>
      </label>
      <div className="flex items-center gap-2">
        <Button type="submit">Save</Button>
        <Button type="button" variant="secondary" onClick={() => { clearByok(); setApiKey(''); setMsg('Cleared. The demo is back on the shared/seeded engine.'); changed(); }}>Clear</Button>
        {msg && <span className="text-sm text-slate-600">{msg}</span>}
      </div>
    </form>
  );
}
