import type { Metadata } from 'next';
import Link from 'next/link';
import { AiMode } from '@/components/ai-mode';
import './globals.css';

export const metadata: Metadata = {
  title: 'Order Exception Triage Agent — demo',
  description: 'Tool-using AI agent for Shopify / Odoo / Amazon order exceptions, with cited evidence, abstention, human approval and an eval harness.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3">
            <Link href="/" className="font-semibold">Exception Triage <span className="font-normal text-slate-500">· ops agent</span></Link>
            <nav className="flex gap-4 text-sm text-slate-600">
              <Link href="/" className="hover:text-slate-900">Queue</Link>
              <Link href="/eval" className="hover:text-slate-900">Eval</Link>
              <Link href="/settings" className="hover:text-slate-900">Settings</Link>
            </nav>
            <div className="ml-auto"><AiMode /></div>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-7xl px-4 pb-8 text-xs text-slate-500">
          Mock Shopify, Odoo, Amazon SP-API and carrier tools over seeded data. Executed actions are simulated; nothing is refunded, cancelled or sent.
        </footer>
      </body>
    </html>
  );
}
