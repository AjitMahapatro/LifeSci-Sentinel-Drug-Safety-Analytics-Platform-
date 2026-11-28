import { api } from "../api";
import { useFetch } from "../hooks/useFetch";
import { DonutChart, HorizontalBarChart, StackedBarChart, TreemapChart } from "../components/charts";
import { Card, EmptyState, ErrorState, KpiCard, Loading, PageHeader } from "../components/ui";

export function OverviewPage() {
  const { data, loading, error } = useFetch(() => api.overview());

  if (loading) return <Loading label="Loading executive overview…" />;
  if (error || !data) return <ErrorState message={error ?? "No data"} />;

  const s = data.summary;
  const topDrugs = data.top_drugs.slice(0, 10).map((d) => ({
    label: d.name,
    value: Number(d.count),
    serious: Number(d.serious ?? 0),
    nonSerious: Number(d.non_serious ?? 0),
  }));
  const topReactions = data.top_reactions.slice(0, 10).map((r) => ({
    label: r.name,
    value: Number(r.count),
    serious: Number(r.serious ?? 0),
  }));
  const nonSerious = Math.max(0, s.total_reports - s.serious_reports);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Overview"
        subtitle="Portfolio-level reporting patterns for adverse-event reports in the current warehouse snapshot."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard label="Total Reports" value={s.total_reports.toLocaleString()} sub="Adverse-event records" />
        <KpiCard label="Total Drugs" value={s.total_drugs.toLocaleString()} sub="Products represented" />
        <KpiCard label="Serious Reports" value={s.serious_reports.toLocaleString()} sub="Reports marked serious" accent="text-red-700 dark:text-red-300" />
        <KpiCard
          label="Serious Rate"
          value={`${(s.serious_rate * 100).toFixed(1)}%`}
          sub="Serious reports / total reports"
          accent="text-amber-700 dark:text-amber-300"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Top Reported Drugs" subtitle="Highest-volume products in descending report count.">
          {topDrugs.length ? <HorizontalBarChart data={topDrugs} height={330} /> : <EmptyState />}
        </Card>

        <Card title="Report Seriousness" subtitle="Distribution of serious and non-serious records across the full snapshot.">
          <DonutChart serious={s.serious_reports} nonSerious={nonSerious} height={330} />
        </Card>

        <Card title="Adverse Reaction Distribution" subtitle="Reaction prevalence by report count; tile area represents volume.">
          {topReactions.length ? <TreemapChart data={topReactions} height={330} /> : <EmptyState />}
        </Card>

        <Card title="Seriousness by Top Drug" subtitle="Serious and non-serious report counts for the highest-volume drugs.">
          {topDrugs.length ? <StackedBarChart data={topDrugs} height={330} /> : <EmptyState />}
        </Card>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        Counts reflect available adverse-event reports. Reported associations do not establish causality or clinical risk.
      </div>
    </div>
  );
}
