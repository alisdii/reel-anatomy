"use client";

import { Area, AreaChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type DayPoint = { day: string; done: number; failed: number };

const INK = "#130e30";
const MUTED = "#5f5c6e";

// The two series differ by form (filled area vs dashed line), not only by colour.
function Legend() {
  return (
    <ul className="flex flex-wrap gap-4 text-[13px]" aria-label="Legend">
      <li className="flex items-center gap-2">
        <span aria-hidden className="h-3 w-5 rounded-sm bg-deep-ink" />
        Finished breakdowns
      </li>
      <li className="flex items-center gap-2">
        <svg aria-hidden width="20" height="4">
          <line x1="0" y1="2" x2="20" y2="2" stroke={MUTED} strokeWidth="2" strokeDasharray="4 3" />
        </svg>
        Failed attempts
      </li>
    </ul>
  );
}

function TooltipBox({ active, payload, label }: { active?: boolean; payload?: { dataKey?: unknown; value?: unknown }[]; label?: unknown }) {
  if (!active || !payload?.length) return null;
  const get = (k: string) => Number(payload.find((p) => p.dataKey === k)?.value ?? 0);
  return (
    <div className="rounded-xl border border-deep-ink/15 bg-white px-3 py-2 text-[13px] shadow-lg">
      <p className="font-semibold">{String(label)}</p>
      <p className="mt-1 flex justify-between gap-6">
        <span className="text-slate">Finished</span>
        <span className="font-medium tabular-nums">{get("done")}</span>
      </p>
      <p className="flex justify-between gap-6">
        <span className="text-slate">Failed</span>
        <span className="font-medium tabular-nums">{get("failed")}</span>
      </p>
    </div>
  );
}

export default function UsageChart({ data }: { data: DayPoint[] }) {
  const total = data.reduce((n, d) => n + d.done, 0);
  return (
    <div>
      <Legend />
      <div
        className="mt-4 h-64 w-full text-[12px]"
        role="img"
        aria-label={`Breakdowns per day over the last ${data.length} days: ${total} finished in total.`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
            <defs>
              <linearGradient id="admin-done" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={INK} stopOpacity={0.22} />
                <stop offset="100%" stopColor={INK} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={INK} strokeOpacity={0.08} />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} tick={{ fill: MUTED }} interval="preserveStartEnd" minTickGap={24} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} tick={{ fill: MUTED }} />
            <Tooltip content={<TooltipBox />} cursor={{ stroke: INK, strokeOpacity: 0.25 }} />
            <Area dataKey="done" type="monotone" isAnimationActive={false} stroke={INK} strokeWidth={2} fill="url(#admin-done)" activeDot={{ r: 4, stroke: "#fff", strokeWidth: 2 }} />
            <Line dataKey="failed" type="monotone" isAnimationActive={false} stroke={MUTED} strokeWidth={2} strokeDasharray="4 3" dot={false} activeDot={{ r: 4, stroke: "#fff", strokeWidth: 2 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-3">
        <summary className="min-h-11 cursor-pointer py-2 text-[14px] font-medium">View as table</summary>
        <div className="max-h-64 overflow-auto">
          <table className="w-full text-left text-[14px]">
            <thead className="text-[12px] uppercase text-slate">
              <tr>
                <th scope="col" className="py-1 font-medium">Day</th>
                <th scope="col" className="py-1 text-right font-medium">Finished</th>
                <th scope="col" className="py-1 text-right font-medium">Failed</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {data.map((d) => (
                <tr key={d.day} className="border-t border-deep-ink/10">
                  <td className="py-1">{d.day}</td>
                  <td className="py-1 text-right">{d.done}</td>
                  <td className="py-1 text-right">{d.failed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
