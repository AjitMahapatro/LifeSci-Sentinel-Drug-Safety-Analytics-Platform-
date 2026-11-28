import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { useFetch } from "../hooks/useFetch";
import { DonutChart, HorizontalBarChart, StackedBarChart, TreemapChart } from "../components/charts";
import {
  Card,
  EmptyState,
  ErrorState,
  KpiCard,
  Loading,
  PageHeader,
  RiskBadge,
} from "../components/ui";

export function DrugPage() {
  const { name } = useParams();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState(name ?? "");
  const list = useFetch(() => api.drugs({ search, limit: 50 }), [search]);
  const selected = name ?? (search || null);

  return (
    <div className="space-y-6">
      <PageHeader title="Drug Investigation" subtitle="Search a drug and review its report profile, associated reactions, and analytical signals." />

      <form className="flex max-w-xl gap-2" onSubmit={(e) => { e.preventDefault(); setSearch(query.trim()); }}>
        <input className="input-base" placeholder="Search by drug name, for example LIPITOR" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button className="btn-primary" type="submit">Search</button>
      </form>

      {list.data && list.data.drugs.length > 0 && (
        <div className="card max-h-52 overflow-y-auto p-2">
          <ul className="text-sm">
            {list.data.drugs.slice(0, 25).map((d) => (
              <li key={d.drug_name}>
                <Link to={`/drugs/${encodeURIComponent(d.drug_name)}`} onClick={() => setSearch(d.drug_name)} className="flex items-center justify-between rounded px-2 py-2 hover:bg-slate-50 dark:hover:bg-slate-800">
                  <span className="font-medium text-slate-700 dark:text-slate-200">{d.drug_name}</span>
                  <span className="text-xs text-slate-500">{d.total_reports.toLocaleString()} reports</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {selected ? <DrugDetail name={selected} /> : <EmptyState title="Ready for investigation" message="Search or select a drug to begin." />}
    </div>
  );
}

function DrugDetail({ name }: { name: string }) {
  const { data, loading, error } = useFetch(() => api.drug(name), [name]);
  if (loading) return <Loading label="Loading drug profile…" />;
  if (error || !data) return <ErrorState message={error ?? "Drug not found"} />;

  const d = data;
  const nonSerious = Math.max(0, d.total_reports - d.serious_reports);
  const topReactions = d.top_reactions.slice(0, 10).map((r) => ({
    label: r.reaction_name,
    value: Number(r.count),
    serious: Number(r.serious ?? 0),
    nonSerious: Number(r.non_serious ?? Math.max(0, r.count - (r.serious ?? 0))),
  }));
  const topReactionName = topReactions[0]?.label;

  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4 p-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Selected drug</div>
          <h2 className="mt-1 text-xl font-semibold text-slate-950 dark:text-slate-100">{d.drug_name}</h2>
        </div>
        <RiskBadge level={d.risk.risk_level} />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard label="Total Reports" value={d.total_reports.toLocaleString()} sub="Available records" />
        <KpiCard label="Serious Reports" value={d.serious_reports.toLocaleString()} sub="Marked serious" accent="text-red-700 dark:text-red-300" />
        <KpiCard label="Serious Rate" value={`${(d.serious_rate * 100).toFixed(1)}%`} sub="Serious / total reports" accent="text-amber-700 dark:text-amber-300" />
        <KpiCard label="Risk Classification" value={<RiskBadge level={d.risk.risk_level} />} sub="Configurable analytical overlay" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Most Frequently Reported Reactions" subtitle="Reported reactions associated with this drug, ranked by count.">
          {topReactions.length ? <HorizontalBarChart data={topReactions} height={330} color="#0f766e" /> : <EmptyState />}
        </Card>
        <Card title="Seriousness Distribution" subtitle="Serious and non-serious reports for the selected drug.">
          <DonutChart serious={d.serious_reports} nonSerious={nonSerious} height={330} />
        </Card>
        <Card title="Seriousness by Reaction" subtitle="Top reactions with serious and non-serious report counts.">
          {topReactions.length ? <StackedBarChart data={topReactions} height={330} /> : <EmptyState />}
        </Card>
        <Card title="Reaction Category Contribution" subtitle="Tile area represents the report volume for each reaction.">
          {topReactions.length ? <TreemapChart data={topReactions} height={330} /> : <EmptyState />}
        </Card>
      </div>

      <Card title="Analytical Summary" subtitle="Plain-language findings for review, based only on the available report data.">
        <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
          <p>
            <strong>{d.drug_name}</strong> has <strong>{d.total_reports.toLocaleString()}</strong> adverse-event reports, of which <strong>{d.serious_reports.toLocaleString()}</strong> ({(d.serious_rate * 100).toFixed(1)}%) are marked serious.
          </p>
          {topReactionName && <p>The most frequently reported associated reaction is <strong>{topReactionName}</strong>.</p>}
          <p>The current classification is <strong>{d.risk.risk_level}</strong>. These patterns may deserve further review, but reporting frequency does not establish causality or a confirmed drug-related effect.</p>
          <details className="rounded border border-slate-200 px-3 py-2 dark:border-slate-700">
            <summary className="cursor-pointer text-xs font-semibold text-slate-600 dark:text-slate-300">Methodology and rationale</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-500 dark:text-slate-400">
              {d.risk.rationale.map((r, i) => <li key={i}>{r}</li>)}
              <li>The priority score and risk label are analytical review aids, not clinical conclusions.</li>
            </ul>
          </details>
        </div>
      </Card>

      <Card title="Safety Signals" subtitle="Drug-reaction combinations currently available for investigation.">
        {d.signals.length ? (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead><tr><th>Reaction</th><th className="text-right">Reports</th><th className="text-right">Serious</th><th className="text-right">Serious Rate</th><th>Risk</th><th /></tr></thead>
              <tbody>
                {d.signals.slice(0, 10).map((s, i) => (
                  <tr key={i}><td>{s.reaction}</td><td className="text-right">{s.reports.toLocaleString()}</td><td className="text-right">{s.serious_reports.toLocaleString()}</td><td className="text-right">{(s.serious_rate * 100).toFixed(1)}%</td><td><RiskBadge level={s.risk_level} /></td><td><Link to={`/signals/${encodeURIComponent(d.drug_name)}/${encodeURIComponent(s.reaction)}`} className="text-brand-700 hover:underline">Investigate</Link></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState message="No safety signals for this drug." />}
      </Card>
    </div>
  );
}
