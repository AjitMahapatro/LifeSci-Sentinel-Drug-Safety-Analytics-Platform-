import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useFetch } from "../hooks/useFetch";
import { Heatmap, HorizontalBarChart, ScatterPlot, StackedBarChart } from "../components/charts";
import { Card, EmptyState, ErrorState, Loading, PageHeader, RiskBadge } from "../components/ui";

const LEVELS = ["", "LOW", "MODERATE", "HIGH", "CRITICAL"];

export function SignalsPage() {
  const [risk, setRisk] = useState("");
  const [minReports, setMinReports] = useState("");
  const [search, setSearch] = useState("");

  const { data, loading, error } = useFetch(
    () => api.signs({ risk_level: risk || undefined, min_reports: minReports ? Number(minReports) : undefined, limit: 200 }),
    [risk, minReports]
  );

  const filtered = (data?.signals ?? []).filter((s) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return s.drug.toLowerCase().includes(q) || s.reaction.toLowerCase().includes(q);
  });

  const priorityData = [...filtered]
    .sort((a, b) => b.priority_score - a.priority_score)
    .slice(0, 10)
    .map((s) => ({ label: `${s.drug} / ${s.reaction}`, value: s.priority_score, serious: s.serious_reports, nonSerious: s.reports - s.serious_reports }));

  const scatterData = filtered.map((s) => ({
    label: `${s.drug} / ${s.reaction}`,
    reports: s.reports,
    seriousRate: s.serious_rate * 100,
    serious: s.serious_reports,
    priority: s.priority_score,
    risk: s.risk_level,
  }));

  const heatmapData = filtered.map((s) => ({ drug: s.drug, reaction: s.reaction, count: s.reports }));

  const riskLevels = ["LOW", "MODERATE", "HIGH", "CRITICAL"];
  const stackedByRisk = riskLevels.map((level) => {
    const rows = filtered.filter((s) => s.risk_level === level);
    return {
      label: level,
      value: rows.reduce((sum, s) => sum + s.reports, 0),
      serious: rows.reduce((sum, s) => sum + s.serious_reports, 0),
      nonSerious: rows.reduce((sum, s) => sum + (s.reports - s.serious_reports), 0),
    };
  }).filter((row) => row.value > 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Safety Signals" subtitle="Review analytical drug-reaction combinations and narrow the investigation set using common filters." />

      <div className="card p-4">
        <div className="grid gap-3 md:grid-cols-[minmax(180px,1fr)_180px_140px]">
          <input className="input-base" placeholder="Filter by drug or reaction…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="input-base" value={risk} onChange={(e) => setRisk(e.target.value)} aria-label="Risk level">
            {LEVELS.map((l) => <option key={l} value={l}>{l === "" ? "All risk levels" : l}</option>)}
          </select>
          <input className="input-base" type="number" min={0} placeholder="Min reports" value={minReports} onChange={(e) => setMinReports(e.target.value)} />
        </div>
      </div>

      {loading && <Loading label="Loading safety signals…" />}
      {error && <ErrorState message={error} />}

      {!loading && !error && (
        <>
          {filtered.length === 0 ? <EmptyState title="No matching signals" message="Change the search, risk level, or minimum report count." /> : (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card title="Highest-Priority Signals" subtitle="Top drug-reaction combinations by the existing priority score.">
                <HorizontalBarChart data={priorityData} height={350} color="#2563eb" valueLabel="Priority score" />
              </Card>

              <Card title="Report Volume vs Serious-Report Rate" subtitle="Each point represents a filtered drug-reaction signal.">
                <ScatterPlot data={scatterData} height={350} />
              </Card>

              <Card title="Signal Heatmap" subtitle="Report counts for the top drugs and reactions in the filtered set." className="lg:col-span-2">
                <Heatmap data={heatmapData} maxRows={8} maxColumns={8} />
              </Card>

              <Card title="Severity by Risk Classification" subtitle="Serious and non-serious report counts grouped by analytical risk level." className="lg:col-span-2">
                <StackedBarChart data={stackedByRisk} height={300} />
              </Card>
            </div>
          )}

          <Card title={`Signal Details (${filtered.length})`} subtitle="Detailed results for the same active filters.">
            {filtered.length === 0 ? <EmptyState message="No signals match the current filters." /> : (
              <div className="overflow-x-auto">
                <table className="table-base">
                  <thead><tr><th>Drug</th><th>Reaction</th><th className="text-right">Reports</th><th className="text-right">Serious</th><th className="text-right">Serious Rate</th><th className="text-right">Priority</th><th>Risk</th><th /></tr></thead>
                  <tbody>
                    {filtered.map((s, i) => (
                      <tr key={`${s.drug}-${s.reaction}-${i}`}>
                        <td className="font-medium text-slate-800 dark:text-slate-200">{s.drug}</td>
                        <td>{s.reaction}</td>
                        <td className="text-right">{s.reports.toLocaleString()}</td>
                        <td className="text-right">{s.serious_reports.toLocaleString()}</td>
                        <td className="text-right">{(s.serious_rate * 100).toFixed(1)}%</td>
                        <td className="text-right">{s.priority_score.toFixed(2)}</td>
                        <td><RiskBadge level={s.risk_level} /></td>
                        <td><Link to={`/signals/${encodeURIComponent(s.drug)}/${encodeURIComponent(s.reaction)}`} className="text-brand-700 hover:underline">Investigate</Link></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
