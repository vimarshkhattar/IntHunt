import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";

type TooltipProps = {
  active?: boolean;
  payload?: Array<{ value: number | string; name?: string }>;
  label?: string | number;
  suffix?: string;
};

function ChartTooltip({ active, payload, label, suffix = "" }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="panel-float px-2.5 py-1.5">
      <p className="text-xs text-fg">{label}</p>
      {payload.map((entry, index) => (
        <p key={index} className="tnum font-mono text-xs text-fg-2">
          {entry.name ? `${entry.name}: ` : ""}
          {entry.value}
          {suffix}
        </p>
      ))}
    </div>
  );
}

/**
 * The main chart. One accent on the highest-scoring role; everything else sits
 * in neutral steps, so the eye lands on the thing that matters.
 */
export function MatchScoreChart({ data }: { data: Array<{ name: string; score: number }> }) {
  const best = data.reduce((max, item) => Math.max(max, item.score), 0);

  return (
    <ResponsiveContainer width="100%" height={280}>
      {/* Values sit on the bars: a direct read beats an axis lookup, and the
          chart keeps a single muted baseline instead of a grid of numbers. */}
      <BarChart data={data} margin={{ top: 24, right: 8, bottom: 8, left: 8 }} barCategoryGap="38%">
        <CartesianGrid strokeDasharray="2 4" vertical={false} horizontalPoints={[]} />
        <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} height={40} tickMargin={10} />
        <YAxis domain={[0, 100]} hide />
        <RechartsTooltip
          content={<ChartTooltip suffix=" fit" />}
          cursor={{ fill: "rgb(var(--line) / 0.07)" }}
        />
        <Bar dataKey="score" radius={[2, 2, 0, 0]} maxBarSize={56}>
          <LabelList
            dataKey="score"
            position="top"
            offset={8}
            fill="rgb(var(--fg-2))"
            style={{ fontFamily: "JetBrains Mono, ui-monospace, monospace", fontSize: 12 }}
          />
          {data.map((entry) => (
            <Cell
              key={entry.name}
              fill={entry.score === best ? "rgb(var(--accent))" : "rgb(var(--line) / 0.22)"}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Two quiet series: what postings ask for, and how much of it you cover. */
export function SkillRadar({
  data,
}: {
  data: Array<{ group: string; required: number; covered: number }>;
}) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <RadarChart data={data} outerRadius="70%">
        <PolarGrid />
        <PolarAngleAxis dataKey="group" />
        <PolarRadiusAxis tick={false} axisLine={false} />
        <Radar
          name="Asked for"
          dataKey="required"
          stroke="rgb(var(--line) / 0.3)"
          fill="rgb(var(--line) / 0.3)"
          fillOpacity={0.2}
        />
        <Radar
          name="You cover"
          dataKey="covered"
          stroke="rgb(var(--accent))"
          fill="rgb(var(--accent))"
          fillOpacity={0.2}
        />
        <RechartsTooltip content={<ChartTooltip />} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
