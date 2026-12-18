'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { loadByok, PROVIDERS, type Byok } from '@/lib/llm';

/** Header indicator: which engine the agent will use in this browser. */
export function AiMode() {
  const [b, setB] = useState<Byok | null | undefined>(undefined);
  useEffect(() => {
    const sync = () => setB(loadByok());
    sync();
    window.addEventListener('byok-changed', sync);
    return () => window.removeEventListener('byok-changed', sync);
  }, []);
  if (b === undefined) return null;
  const label = b ? `${PROVIDERS.find((p) => p.id === b.provider)?.label ?? b.provider} · ${b.model}` : 'No key: shared/seeded';
  return (
    <Link href="/settings" className={`rounded-full px-2.5 py-1 text-xs ring-1 ${b ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
      AI: {label}
    </Link>
  );
}
