'use client';

import { memo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import type { SpeedSample } from '@/lib/typing/types';
import { useDark } from '@/hooks/use-dark';

/* ------------------------------------------------------------------ */
/* WpmChart — compact live WPM graph during typing                     */
/* ------------------------------------------------------------------ */

interface WpmChartProps {
  samples: SpeedSample[];
  height?: number;
  targetWpm?: number;
  className?: string;
}

function WpmChartInner({ samples, height = 150, targetWpm, className }: WpmChartProps) {
  const dark = useDark();
  const data = samples.length === 0 ? [{ t: 0, wpm: 0 }] : samples;

  const gridColor = dark ? '#243050' : '#e2e8f0';
  const axisColor = dark ? '#3a4a75' : '#cbd5e1';
  const tickColor = dark ? '#8a94a9' : '#64748b';
  const lineColor = dark ? '#818cf8' : '#4f46e5';

  return (
    <div className={className} style={{ height }} aria-label="WPM over time chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
          <XAxis
            dataKey="t"
            tick={{ fontSize: 10, fill: tickColor }}
            tickFormatter={(t: number) => `${Math.round(t)}s`}
            stroke={axisColor}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fontSize: 10, fill: tickColor }}
            stroke={axisColor}
            domain={[0, (max: number) => Math.max(20, Math.ceil(max * 1.2))]}
          />
          <Tooltip
            formatter={(value: number | string, name: string) => [
              name === 'wpm' ? `${Math.round(Number(value))} WPM` : String(value),
              name === 'wpm' ? 'Speed' : name,
            ]}
            labelFormatter={(t) => `${Math.round(Number(t))}s`}
            contentStyle={{
              borderRadius: 10,
              border: `1px solid ${gridColor}`,
              fontSize: 12,
              backgroundColor: dark ? '#131c30' : '#ffffff',
              color: dark ? '#e6eaf2' : '#0f172a',
              boxShadow: '0 2px 8px rgba(15, 23, 42, 0.10)',
            }}
          />
          {typeof targetWpm === 'number' && targetWpm > 0 && (
            <ReferenceLine
              y={targetWpm}
              stroke={dark ? '#fbbf24' : '#f59e0b'}
              strokeDasharray="5 4"
              label={{ value: 'Target', fontSize: 10, fill: dark ? '#fbbf24' : '#f59e0b', position: 'right' }}
            />
          )}
          <Line
            type="monotone"
            dataKey="wpm"
            stroke={lineColor}
            strokeWidth={2.4}
            dot={false}
            activeDot={{ r: 4, fill: lineColor }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export const WpmChart = memo(WpmChartInner);
