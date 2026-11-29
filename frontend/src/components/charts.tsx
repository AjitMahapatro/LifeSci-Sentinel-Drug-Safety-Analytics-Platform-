import { useEffect, useState } from "react";
import {
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";

export interface ChartDatum {
  label: string;
  value: number;
  serious?: number;
  nonSerious?: number;
}

function useThemeMode() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  useEffect(() => {
    const observer = new MutationObserver(() => {
      setDark(document.documentElement.classList.contains("dark"));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  return dark;
}

function tooltipStyle(dark: boolean) {
  return {
    backgroundColor: dark ? "#111827" : "#ffffff",
    border: `1px solid ${dark ? "#334155" : "#e2e8f0"}`,
    borderRadius: 8,
    color: dark ? "#f8fafc" : "#0f172a",
    fontSize: 12,
  };
}

export function HorizontalBarChart({
  data,
  height = 300,
  color = "#2563eb",
  valueLabel = "Reports",
}: {
  data: ChartDatum[];
  height?: number;
  color?: string;
  valueLabel?: string;
}) {
  const dark = useThemeMode();
  const axis = dark ? "#94a3b8" : "#64748b";
  const grid = dark ? "#334155" : "#e2e8f0";
  if (!data.length) return null;

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsBarChart data={data} layout="vertical" margin={{ top: 8, right: 48, left: 8, bottom: 8 }}>
          <CartesianGrid stroke={grid} strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tick={{ fill: axis, fontSize: 11 }} axisLine={{ stroke: grid }} />
          <YAxis
            type="category"
            dataKey="label"
            width={112}
            tick={{ fill: axis, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: dark ? "#1f2937" : "#f1f5f9" }}
            contentStyle={tooltipStyle(dark)}
            formatter={(value) => [Number(value).toLocaleString(), valueLabel]}
          />
          <Bar dataKey="value" fill={color} radius={[0, 4, 4, 0]} maxBarSize={22}>
            <LabelList dataKey="value" position="right" fill={axis} fontSize={11} formatter={(v) => typeof v === "number" ? v.toLocaleString() : String(v)} />
          </Bar>
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DonutChart({
  serious,
  nonSerious,
  height = 260,
}: {
  serious: number;
  nonSerious: number;
  height?: number;
}) {
  const dark = useThemeMode();
  const total = serious + nonSerious;
  const data = [
    { name: "Serious", value: serious },
    { name: "Non-serious", value: nonSerious },
  ];

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="48%"
            innerRadius="58%"
            outerRadius="78%"
            paddingAngle={2}
            label={({ name, value, percent }) => `${name}: ${Number(value).toLocaleString()} (${((percent ?? 0) * 100).toFixed(1)}%)`}
          >
            <Cell fill="#dc2626" />
            <Cell fill="#0f766e" />
          </Pie>
          <Tooltip
            contentStyle={tooltipStyle(dark)}
            formatter={(value, name) => {
              const numeric = Number(value ?? 0);
              return [`${numeric.toLocaleString()} (${total ? ((numeric / total) * 100).toFixed(1) : "0.0"}%)`, String(name ?? "")];
            }}
          />
          <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{ color: dark ? "#cbd5e1" : "#475569", fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none -mt-[55%] text-center sm:-mt-[150px]">
        <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{total.toLocaleString()}</div>
        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Total reports</div>
      </div>
    </div>
  );
}

export function TreemapChart({
  data,
  height = 300,
}: {
  data: ChartDatum[];
  height?: number;
}) {
  const dark = useThemeMode();
  if (!data.length) return null;
  const palette = ["#2563eb", "#0f766e", "#7c3aed", "#0891b2", "#d97706", "#dc2626", "#4f46e5", "#059669"];

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <Treemap
          data={data.map((item) => ({ name: item.label, size: item.value, serious: item.serious ?? 0 }))}
          dataKey="size"
          stroke={dark ? "#111827" : "#ffffff"}
          content={({ x, y, width, height, index, name, size }: any) => (
            <g>
              <title>{`${String(name)}: ${Number(size).toLocaleString()} reports`}</title>
              <rect x={x} y={y} width={width} height={height} fill={palette[index % palette.length]} opacity={0.92} rx={3} />
              {width > 52 && height > 30 && (
                <>
                  <text
                    x={x + 8}
                    y={y + 20}
                    fill="#ffffff"
                    stroke="#0f172a"
                    strokeWidth={2}
                    paintOrder="stroke"
                    fontSize={width < 88 ? 10 : 12}
                    fontWeight={800}
                    textLength={Math.min(Math.max(0, width - 14), String(name).length * (width < 88 ? 6 : 7))}
                    lengthAdjust="spacingAndGlyphs"
                  >
                    {String(name).length > 18 ? `${String(name).slice(0, 17)}…` : name}
                  </text>
                  {width >= 70 && (
                    <text
                      x={x + 8}
                      y={y + 38}
                      fill="#f8fafc"
                      stroke="#0f172a"
                      strokeWidth={1.5}
                      paintOrder="stroke"
                      fontSize={width < 88 ? 9 : 11}
                      fontWeight={700}
                    >
                      {Number(size).toLocaleString()} reports
                    </text>
                  )}
                </>
              )}
            </g>
          )}
        >
        </Treemap>
      </ResponsiveContainer>
    </div>
  );
}

export function StackedBarChart({
  data,
  height = 300,
}: {
  data: ChartDatum[];
  height?: number;
}) {
  const dark = useThemeMode();
  const axis = dark ? "#94a3b8" : "#64748b";
  const grid = dark ? "#334155" : "#e2e8f0";
  const chartData = data.map((item) => ({
    label: item.label,
    Serious: item.serious ?? 0,
    "Non-serious": item.nonSerious ?? 0,
  }));

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsBarChart data={chartData} layout="vertical" margin={{ top: 8, right: 24, left: 8, bottom: 8 }}>
          <CartesianGrid stroke={grid} strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tick={{ fill: axis, fontSize: 11 }} axisLine={{ stroke: grid }} />
          <YAxis type="category" dataKey="label" width={112} tick={{ fill: axis, fontSize: 11 }} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={tooltipStyle(dark)} />
          <Legend wrapperStyle={{ color: axis, fontSize: 12 }} />
          <Bar dataKey="Serious" stackId="severity" fill="#dc2626" maxBarSize={22} />
          <Bar dataKey="Non-serious" stackId="severity" fill="#0f766e" radius={[0, 4, 4, 0]} maxBarSize={22} />
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ScatterPlot({
  data,
  height = 320,
}: {
  data: Array<{ label: string; reports: number; seriousRate: number; serious: number; priority: number; risk: string }>;
  height?: number;
}) {
  const dark = useThemeMode();
  const axis = dark ? "#94a3b8" : "#64748b";
  const grid = dark ? "#334155" : "#e2e8f0";
  const riskColors: Record<string, string> = { CRITICAL: "#dc2626", HIGH: "#ea580c", MODERATE: "#d97706", LOW: "#059669" };

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 12, right: 24, bottom: 24, left: 12 }}>
          <CartesianGrid stroke={grid} strokeDasharray="3 3" />
          <XAxis type="number" dataKey="reports" name="Report count" tick={{ fill: axis, fontSize: 11 }} label={{ value: "Report count", position: "insideBottom", offset: -12, fill: axis, fontSize: 11 }} />
          <YAxis type="number" dataKey="seriousRate" name="Serious report rate" unit="%" domain={[0, 100]} tick={{ fill: axis, fontSize: 11 }} label={{ value: "Serious report rate (%)", angle: -90, position: "insideLeft", fill: axis, fontSize: 11 }} />
          <ZAxis range={[70, 220]} />
          <Tooltip
            contentStyle={tooltipStyle(dark)}
            formatter={(value, name) => {
              const numeric = Number(value ?? 0);
              const label = String(name ?? "");
              return [label === "Serious report rate" ? `${numeric.toFixed(1)}%` : numeric.toLocaleString(), label];
            }}
            labelFormatter={(_, payload) => payload?.[0]?.payload?.label ?? ""}
          />
          {Object.entries(riskColors).map(([risk, color]) => (
            <Scatter
              key={risk}
              name={risk}
              data={data.filter((d) => d.risk === risk)}
              fill={color}
            />
          ))}
          <Legend wrapperStyle={{ color: axis, fontSize: 12 }} />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface HeatmapDatum {
  drug: string;
  reaction: string;
  count: number;
}

export function Heatmap({ data, maxRows = 8, maxColumns = 8 }: { data: HeatmapDatum[]; maxRows?: number; maxColumns?: number }) {
  const dark = useThemeMode();
  const drugTotals = new Map<string, number>();
  const reactionTotals = new Map<string, number>();
  data.forEach((d) => {
    drugTotals.set(d.drug, (drugTotals.get(d.drug) ?? 0) + d.count);
    reactionTotals.set(d.reaction, (reactionTotals.get(d.reaction) ?? 0) + d.count);
  });
  const drugs = [...drugTotals.entries()].sort((a, b) => b[1] - a[1]).slice(0, maxRows).map(([name]) => name);
  const reactions = [...reactionTotals.entries()].sort((a, b) => b[1] - a[1]).slice(0, maxColumns).map(([name]) => name);
  const lookup = new Map(data.map((d) => [`${d.drug}|${d.reaction}`, d.count]));
  const max = Math.max(1, ...data.map((d) => d.count));

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[720px]">
        <div className="grid gap-1" style={{ gridTemplateColumns: `130px repeat(${reactions.length}, minmax(70px, 1fr))` }}>
          <div />
          {reactions.map((reaction) => (
            <div key={reaction} className="break-words px-1 pb-2 text-center text-[10px] font-semibold text-slate-500 dark:text-slate-400" title={reaction}>{reaction}</div>
          ))}
          {drugs.map((drug) => (
            <div key={drug} className="contents">
              <div className="flex items-center pr-2 text-xs font-medium text-slate-700 dark:text-slate-300" title={drug}>{drug.length > 18 ? `${drug.slice(0, 17)}…` : drug}</div>
              {reactions.map((reaction) => {
                const count = lookup.get(`${drug}|${reaction}`) ?? 0;
                const intensity = count / max;
                const background = count === 0
                  ? (dark ? "#1f2937" : "#f1f5f9")
                  : `rgba(37, 99, 235, ${0.18 + intensity * 0.82})`;
                return (
                  <div
                    key={`${drug}-${reaction}`}
                    title={`${drug} / ${reaction}: ${count.toLocaleString()} reports`}
                    className="flex h-11 items-center justify-center rounded text-[11px] font-semibold"
                    style={{ backgroundColor: background, color: count > max * 0.55 ? "#fff" : (dark ? "#cbd5e1" : "#334155") }}
                  >
                    {count || ""}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BarChart(props: { data: ChartDatum[]; height?: number; color?: string }) {
  return <HorizontalBarChart data={props.data} height={props.height} color={props.color} />;
}
