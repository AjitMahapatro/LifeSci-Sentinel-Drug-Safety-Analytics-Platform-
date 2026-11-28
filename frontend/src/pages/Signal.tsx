import { useParams } from "react-router-dom";
import { api } from "../api";
import { useFetch } from "../hooks/useFetch";
import {
  Card,
  EmptyState,
  ErrorState,
  KpiCard,
  Loading,
  RiskBadge,
} from "../components/ui";

export function SignalPage() {
  const { drug, reaction } = useParams();
  const { data, loading, error } = useFetch(
    () =>
      drug && reaction
        ? api.signal(drug, reaction)
        : Promise.reject(new Error("Missing drug/reaction")),
    [drug, reaction]
  );

  if (loading) return <Loading label="Loading signal investigation…" />;
  if (error || !data) return <ErrorState message={error ?? "Signal not found"} />;

  const s = data;
  const dq = s.data_quality ?? {};
  const dqStatus = dq.status ?? "UNKNOWN";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Drug-reaction investigation</div>
          <h1 className="mt-1 text-2xl font-semibold text-slate-950 dark:text-slate-100">{s.drug} / {s.reaction}</h1>
        </div>
        <RiskBadge level={s.risk_level} />
      </div>

      <div className="card p-4">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Signal Identity
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <div className="kpi-label">Drug</div>
            <div className="font-medium text-slate-800">{s.drug}</div>
          </div>
          <div>
            <div className="kpi-label">Reaction</div>
            <div className="font-medium text-slate-800">{s.reaction}</div>
          </div>
          <div>
            <div className="kpi-label">Risk Level</div>
            <RiskBadge level={s.risk_level} />
          </div>
          <div>
            <div className="kpi-label">Priority Score</div>
            <div className="font-semibold text-slate-900">
              {s.priority_score.toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard label="Reports" value={s.reports.toLocaleString()} />
        <KpiCard label="Serious Reports" value={s.serious_reports.toLocaleString()} />
        <KpiCard
          label="Serious Rate"
          value={`${Math.round(s.serious_rate * 100)}%`}
        />
        <KpiCard
          label="Data Quality"
          value={
            <span
              className={
                dqStatus === "PASS"
                  ? "text-emerald-600"
                  : dqStatus === "WARNING"
                  ? "text-amber-600"
                  : "text-slate-500"
              }
            >
              {dqStatus}
            </span>
          }
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Analytical Summary" subtitle="Why this drug-reaction combination may deserve review.">
          <p className="text-sm leading-6 text-slate-700 dark:text-slate-300">
            This combination contains <strong>{s.reports.toLocaleString()} reports</strong>, including <strong>{s.serious_reports.toLocaleString()} marked serious</strong>. The observed serious-report rate is <strong>{(s.serious_rate * 100).toFixed(1)}%</strong>, and the combination is classified <strong>{s.risk_level}</strong>. These results are review signals only and do not establish causality or clinical risk.
          </p>
          <details className="mt-3 rounded border border-slate-200 px-3 py-2 text-xs dark:border-slate-700">
            <summary className="cursor-pointer font-semibold text-slate-600 dark:text-slate-300">Methodology and rationale</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-500 dark:text-slate-400">
              {(s.rationale ?? []).map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </details>
        </Card>

        <Card title="Data Quality">
          <ul className="space-y-1 text-sm text-slate-600">
            <li className="flex items-center gap-2">
              <DqMark ok={dqStatus === "PASS"} />
              Required fields validated
            </li>
            <li className="flex items-center gap-2">
              <DqMark ok={dq.duplicate_checks_passed} />
              Duplicate checks passed
            </li>
            <li className="flex items-center gap-2">
              <DqMark ok={dqStatus === "PASS"} />
              Referential integrity
            </li>
          </ul>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Associated Reactions">
          {s.associated_reactions?.length ? (
            <ul className="divide-y divide-slate-100 text-sm">
              {(s.associated_reactions ?? []).slice(0, 10).map((r) => (
                <li key={r.name} className="flex justify-between py-1.5">
                  <span className="text-slate-700">{r.name}</span>
                  <span className="text-slate-500">{r.count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState message="No associated reactions." />
          )}
        </Card>
        <Card title="Associated Drugs">
          {s.associated_drugs?.length ? (
            <ul className="divide-y divide-slate-100 text-sm">
              {(s.associated_drugs ?? []).slice(0, 10).map((d) => (
                <li key={d.name} className="flex justify-between py-1.5">
                  <span className="text-slate-700">{d.name}</span>
                  <span className="text-slate-500">{d.count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState message="No associated drugs." />
          )}
        </Card>
      </div>

      <Card title="Interpretation">
        <p className="text-sm text-slate-600">
          This represents an <strong>analytical safety signal</strong> requiring
          further investigation. It does not establish causality, clinical risk,
          or a regulatory conclusion.
        </p>
      </Card>
    </div>
  );
}

function DqMark({ ok }: { ok?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${
        ok
          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200"
          : "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-200"
      }`}
    >
      {ok ? "✓" : "!"}
    </span>
  );
}
