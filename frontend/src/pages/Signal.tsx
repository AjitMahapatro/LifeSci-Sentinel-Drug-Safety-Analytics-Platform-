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
  const hasLimitedEvidence = s.reports < 5;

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
          Investigation scope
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
            <div className="kpi-label">Triage classification</div>
            <RiskBadge level={s.risk_level} />
          </div>
          <div>
            <div className="kpi-label">Drug-level priority score</div>
            <div className="font-semibold text-slate-900">
              {s.priority_score.toFixed(2)}
            </div>
            <div className="mt-1 text-xs text-slate-500">Calculated across all {s.drug} reports</div>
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
        <Card title="Selected-pair evidence" subtitle="Evidence for this exact drug and reaction pair.">
          <p className="text-sm leading-6 text-slate-700 dark:text-slate-300">
            This pair appears in <strong>{s.reports.toLocaleString()} reports</strong>, including <strong>{s.serious_reports.toLocaleString()} marked serious</strong>. Its observed serious-report rate is <strong>{(s.serious_rate * 100).toFixed(1)}%</strong>. The <strong>{s.risk_level}</strong> triage classification uses both this pair's evidence and the <strong>{s.drug}</strong> drug-level priority score of <strong>{s.priority_score.toFixed(2)}</strong>; it is not a causal finding.
          </p>
          {hasLimitedEvidence && (
            <p className="mt-3 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              Limited evidence: this pair has fewer than 5 reports. Use it as a triage prompt, then review case-level clinical evidence outside this dashboard.
            </p>
          )}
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
        <Card
          title={`Other reactions reported for ${s.drug}`}
          subtitle="Across all reports where this is the first-listed drug. Counts are reports; this is context, not a causal association."
        >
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
        <Card
          title={`Other first-listed drugs reported with ${s.reaction}`}
          subtitle="Across all reports containing this reaction. These drugs are not necessarily co-administered with the selected drug."
        >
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

      <Card title="How an analyst should use this view">
        <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
          Start with the selected-pair evidence, then use the two contextual lists to decide whether the pattern is isolated or part of a broader reporting profile. The next step is case-level clinical review—such as indication, concomitant medicines, timing, and case versioning—before drawing any safety conclusion.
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
