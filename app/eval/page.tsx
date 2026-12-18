import { EvalRunner } from '@/components/eval-runner';

export default function EvalPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Eval harness</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">
          Runs the agent over all 8 seeded cases and compares classification, recommended action and the abstain flag with the
          expected outcome. A case that should abstain passes only if the agent abstained and offered no action, whatever it
          proposed first. Out-of-list proposals blocked by the guard are listed per case.
        </p>
      </div>
      <EvalRunner />
    </div>
  );
}
