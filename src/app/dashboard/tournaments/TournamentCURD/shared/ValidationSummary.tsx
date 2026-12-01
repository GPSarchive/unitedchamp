//app/dashboard/tournaments/TournamentCURD/shared/ValidationSummary.tsx
"use client";
import { AlertTriangle as IconWarn } from "lucide-react";

export default function ValidationSummary({ errors }: { errors: string[] }) {
  if (!errors.length) return null;
  return (
    <div className="border border-rose-500/25 bg-rose-500/8 text-rose-300 rounded-xl p-4">
      <div className="text-xs text-rose-400 font-semibold uppercase tracking-wider mb-2"><IconWarn aria-hidden className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />Fix the following:</div>
      <ul className="list-disc pl-5 space-y-0.5 text-sm">
        {errors.map((e, i) => (
          <li key={i}>{e}</li>
        ))}
      </ul>
    </div>
  );
}
