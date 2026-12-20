import { useEffect, useMemo, useState } from 'react';
import { request } from '../api';

const PAGE_SIZE = 50;
const CATEGORY_COLORS = ['#315e91', '#5e86b0', '#16a36a', '#e5a23b', '#d95c5c', '#7b6ba8', '#4b9ba6', '#8b97b1'];
const STATUS_COLORS = { Pending: '#e5a23b', 'In Progress': '#315e91', Resolved: '#16a36a' };
const SENTIMENT_COLORS = { Positive: '#16a36a', Neutral: '#8b97b1', Negative: '#d95c5c' };
const WARD_STATUS_SERIES = [
  { key: 'pending', label: 'Pending', color: STATUS_COLORS.Pending },
  { key: 'inProgress', label: 'In Progress', color: STATUS_COLORS['In Progress'] },
  { key: 'resolved', label: 'Resolved', color: STATUS_COLORS.Resolved },
];

async function fetchAllGrievances(signal) {
  const firstPage = await request(`/api/grievances?page=1&limit=${PAGE_SIZE}`, { signal });
  if (!Array.isArray(firstPage.data) || !Number.isInteger(firstPage.pagination?.totalPages)) {
    throw new Error('The grievance API returned an invalid paginated response.');
  }

  const rows = [...firstPage.data];
  for (let page = 2; page <= firstPage.pagination.totalPages; page += 1) {
    const result = await request(`/api/grievances?page=${page}&limit=${PAGE_SIZE}`, { signal });
    if (!Array.isArray(result.data)) throw new Error('The grievance API returned an invalid page of records.');
    rows.push(...result.data);
  }
  return rows;
}

function ChartCard({ title, subtitle, children, wide = false }) {
  return (
    <section className={`card analytics-chart${wide ? ' analytics-chart-wide' : ''}`} aria-label={title}>
      <div className="analytics-chart-heading">
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function ChartLegend({ items }) {
  return (
    <ul className="visual-legend">
      {items.map((item) => (
        <li key={item.label}>
          <i style={{ backgroundColor: item.color }} />
          <span>{item.label}</span>
          <strong>{item.display}</strong>
        </li>
      ))}
    </ul>
  );
}

function BarPlot({ data, unit }) {
  if (!data.length) return <p className="chart-empty">No records available to chart.</p>;

  const width = 760;
  const left = 188;
  const right = 46;
  const top = 12;
  const rowHeight = 34;
  const bottom = 32;
  const plotWidth = width - left - right;
  const plotBottom = top + data.length * rowHeight;
  const height = plotBottom + bottom;
  const maxValue = Math.max(1, ...data.map((item) => item.value));
  const ticks = Array.from({ length: 5 }, (_, index) => (maxValue * index) / 4);

  return (
    <svg
      className="analytics-svg"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`${unit} by ${data.length} entries`}
    >
      {ticks.map((tick, index) => {
        const x = left + (plotWidth * index) / 4;
        return (
          <g key={index}>
            <line className="chart-gridline" x1={x} x2={x} y1={top - 4} y2={plotBottom} />
            <text className="chart-tick-label" x={x} y={height - 6} textAnchor="middle">{Math.round(tick)}</text>
          </g>
        );
      })}
      {data.map((item, index) => {
        const y = top + index * rowHeight + 7;
        const barWidth = (item.value / maxValue) * plotWidth;
        return (
          <g key={item.label}>
            <text className="chart-row-label" x={0} y={y + 13}>{item.label}</text>
            <rect
              className="chart-bar"
              x={left}
              y={y}
              width={barWidth}
              height={18}
              rx={5}
              fill={item.color || '#315e91'}
              tabIndex={0}
              aria-label={`${item.label}: ${item.value} ${unit}`}
            >
              <title>{`${item.label}: ${item.value} ${unit}`}</title>
            </rect>
            <text className="chart-value-label" x={left + plotWidth + 8} y={y + 13}>{item.value}</text>
          </g>
        );
      })}
    </svg>
  );
}

function SeriesLegend({ items }) {
  return (
    <ul className="series-legend" aria-label="Grievance status legend">
      {items.map((item) => (
        <li key={item.key}><i style={{ backgroundColor: item.color }} />{item.label}</li>
      ))}
    </ul>
  );
}

function splitWardLabel(label) {
  return label.split(/\s+/).reduce((lines, word) => {
    const lastLine = lines[lines.length - 1];
    if (lastLine && `${lastLine} ${word}`.length <= 11) {
      lines[lines.length - 1] = `${lastLine} ${word}`;
    } else {
      lines.push(word);
    }
    return lines;
  }, []);
}

function ClusteredWardColumnPlot({ data }) {
  if (!data.length) return <p className="chart-empty">No ward records available to chart.</p>;

  const width = 760;
  const height = 320;
  const left = 44;
  const right = 16;
  const top = 16;
  const bottom = 76;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const plotBottom = top + plotHeight;
  const groupWidth = plotWidth / data.length;
  const barGap = 3;
  const barWidth = Math.min(20, (groupWidth * 0.72 - (barGap * (WARD_STATUS_SERIES.length - 1))) / WARD_STATUS_SERIES.length);
  const maxValue = Math.max(1, ...data.flatMap((ward) => WARD_STATUS_SERIES.map((series) => ward[series.key])));
  const tickCount = Math.min(maxValue + 1, 5);
  const ticks = Array.from({ length: tickCount }, (_, index) => Math.round((maxValue * index) / (tickCount - 1)));

  return (
    <svg
      className="analytics-svg"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Clustered grievance status column chart by ward: ${data.map((ward) => `${ward.name}, pending ${ward.pending}, in progress ${ward.inProgress}, resolved ${ward.resolved}`).join('; ')}`}
    >
      {ticks.map((tick, index) => {
        const y = plotBottom - (plotHeight * tick) / maxValue;
        return (
          <g key={index}>
            <line className="chart-gridline" x1={left} x2={width - right} y1={y} y2={y} />
            <text className="chart-tick-label" x={left - 9} y={y + 4} textAnchor="end">{tick}</text>
          </g>
        );
      })}
      {data.map((ward, index) => {
        const groupCenter = left + (groupWidth * index) + (groupWidth / 2);
        const groupBarsWidth = (barWidth * WARD_STATUS_SERIES.length) + (barGap * (WARD_STATUS_SERIES.length - 1));
        const groupStart = groupCenter - (groupBarsWidth / 2);
        const labelLines = splitWardLabel(ward.name);
        return (
          <g key={ward.name}>
            <text className="chart-row-label" x={groupCenter} y={plotBottom + 18} textAnchor="middle">
              {labelLines.map((line, lineIndex) => (
                <tspan key={line} x={groupCenter} dy={lineIndex === 0 ? 0 : 13}>{line}</tspan>
              ))}
            </text>
            {WARD_STATUS_SERIES.map((series, seriesIndex) => {
              const value = ward[series.key];
              const barHeight = (value / maxValue) * plotHeight;
              return (
                <rect
                  key={series.key}
                  className="chart-bar"
                  x={groupStart + (seriesIndex * (barWidth + barGap))}
                  y={plotBottom - barHeight}
                  width={barWidth}
                  height={barHeight}
                  rx={Math.min(4, barWidth / 2)}
                  fill={series.color}
                  tabIndex={0}
                  aria-label={`${ward.name}: ${series.label}, ${value} grievances`}
                >
                  <title>{`${ward.name} · ${series.label}: ${value} grievances`}</title>
                </rect>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

function LinePlot({ data }) {
  if (!data.length) return <p className="chart-empty">No dated grievance records available.</p>;

  const width = 760;
  const height = 270;
  const left = 46;
  const right = 18;
  const top = 18;
  const bottom = 42;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const maxValue = Math.max(4, Math.ceil(Math.max(...data.map((item) => item.value)) / 4) * 4);
  const points = data.map((item, index) => ({
    ...item,
    x: left + (data.length === 1 ? plotWidth / 2 : (index * plotWidth) / (data.length - 1)),
    y: top + plotHeight - (item.value / maxValue) * plotHeight,
  }));
  const ticks = Array.from({ length: 5 }, (_, index) => (maxValue * index) / 4);

  return (
    <svg
      className="analytics-svg"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Weekly grievance count: ${data.map((item) => `${item.label}, ${item.value}`).join('; ')}`}
    >
      {ticks.map((tick, index) => {
        const y = top + plotHeight - (plotHeight * index) / 4;
        return (
          <g key={index}>
            <line className="chart-gridline" x1={left} x2={width - right} y1={y} y2={y} />
            <text className="chart-tick-label" x={left - 10} y={y + 4} textAnchor="end">{Math.round(tick)}</text>
          </g>
        );
      })}
      <polyline className="chart-line" points={points.map((point) => `${point.x},${point.y}`).join(' ')} />
      {points.map((point) => (
        <g key={point.label}>
          <circle className="chart-point" cx={point.x} cy={point.y} r={4.5} tabIndex={0} aria-label={`${point.label}: ${point.value} grievances`}>
            <title>{`${point.label}: ${point.value} grievances`}</title>
          </circle>
          <text className="chart-tick-label" x={point.x} y={height - 12} textAnchor="middle">{point.label}</text>
        </g>
      ))}
    </svg>
  );
}

function chartPoint(angle, radius) {
  const radians = ((angle - 90) * Math.PI) / 180;
  return { x: 120 + radius * Math.cos(radians), y: 120 + radius * Math.sin(radians) };
}

function circlePath(radius) {
  return `M 120 ${120 - radius} A ${radius} ${radius} 0 1 1 120 ${120 + radius} A ${radius} ${radius} 0 1 1 120 ${120 - radius} Z`;
}

function slicePath(start, end, outerRadius, innerRadius) {
  if (end - start >= 359.999) {
    return innerRadius ? `${circlePath(outerRadius)} ${circlePath(innerRadius)}` : circlePath(outerRadius);
  }
  const outerStart = chartPoint(start, outerRadius);
  const outerEnd = chartPoint(end, outerRadius);
  const largeArc = end - start > 180 ? 1 : 0;
  if (!innerRadius) {
    return `M 120 120 L ${outerStart.x} ${outerStart.y} A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y} Z`;
  }
  const innerEnd = chartPoint(end, innerRadius);
  const innerStart = chartPoint(start, innerRadius);
  return `M ${outerStart.x} ${outerStart.y} A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y} L ${innerEnd.x} ${innerEnd.y} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y} Z`;
}

function CirclePlot({ segments, type, totalLabel }) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const isDoughnut = type === 'doughnut';
  const outerRadius = isDoughnut ? 72 : 60;
  const innerRadius = isDoughnut ? 48 : 0;
  let angle = 0;
  const visibleSegments = segments.filter((segment) => segment.value > 0);

  return (
    <div className="circle-plot-layout">
      <svg
        className="circle-plot"
        viewBox="0 0 240 240"
        role="img"
        aria-label={segments.map((segment) => `${segment.label}: ${segment.display}`).join(', ')}
      >
        <circle cx="120" cy="120" r={outerRadius} fill="#edf1f6" />
        {visibleSegments.map((segment) => {
          const start = angle;
          angle += (segment.value / total) * 360;
          return (
            <path
              key={segment.label}
              className="circle-slice"
              d={slicePath(start, angle, outerRadius, innerRadius)}
              fill={segment.color}
              fillRule="evenodd"
              tabIndex={0}
              aria-label={`${segment.label}: ${segment.display}`}
            >
              <title>{`${segment.label}: ${segment.display}`}</title>
            </path>
          );
        })}
        {isDoughnut && (
          <>
            <circle cx="120" cy="120" r={innerRadius - 1} fill="#fff" />
            <text className="donut-center-value" x="120" y="117" textAnchor="middle">{total}</text>
            <text className="donut-center-label" x="120" y="139" textAnchor="middle">{totalLabel}</text>
          </>
        )}
      </svg>
      <ChartLegend items={segments} />
    </div>
  );
}

function startOfWeek(date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

function weeklyTrend(records) {
  const dates = records.map((record) => new Date(record.createdAt)).filter((date) => !Number.isNaN(date.getTime()));
  if (!dates.length) return [];

  const latest = new Date(Math.max(...dates.map((date) => date.getTime())));
  const lastWeek = startOfWeek(latest);
  const buckets = Array.from({ length: 8 }, (_, index) => {
    const week = new Date(lastWeek);
    week.setDate(week.getDate() - (7 * (7 - index)));
    return {
      key: week.getTime(),
      label: week.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      value: 0,
    };
  });
  const counts = new Map(buckets.map((bucket) => [bucket.key, bucket]));

  dates.forEach((date) => {
    const bucket = counts.get(startOfWeek(date).getTime());
    if (bucket) bucket.value += 1;
  });
  return buckets;
}

export default function AnalyticsCharts({ analytics, categories }) {
  const [records, setRecords] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setRecords(null);
    setLoadError('');
    fetchAllGrievances(controller.signal)
      .then(setRecords)
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message);
      });
    return () => controller.abort();
  }, [retry]);

  const categoryData = useMemo(() => {
    if (!records) return [];
    const counts = new Map(categories.map((category) => [category, 0]));
    records.forEach((record) => {
      if (record.category) counts.set(record.category, (counts.get(record.category) || 0) + 1);
    });
    return [...counts.entries()]
      .map(([label, value], index) => ({ label, value, color: CATEGORY_COLORS[index % CATEGORY_COLORS.length] }))
      .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
  }, [categories, records]);

  const trendData = useMemo(() => (records ? weeklyTrend(records) : []), [records]);
  const wardData = [...analytics.wards].sort((a, b) => b.grievances - a.grievances);
  const status = analytics.grievanceStatus;
  const statusSegments = [
    { label: 'Pending', value: status.pending, color: STATUS_COLORS.Pending },
    { label: 'In progress', value: status.inProgress, color: STATUS_COLORS['In Progress'] },
    { label: 'Resolved', value: status.resolved, color: STATUS_COLORS.Resolved },
  ].map((segment) => ({
    ...segment,
    display: `${segment.value} · ${status.total ? Math.round((segment.value / status.total) * 100) : 0}%`,
  }));
  const sentimentTotal = analytics.sentiment.reduce((sum, item) => sum + item.count, 0);
  const sentimentSegments = analytics.sentiment.map((item) => ({
    label: item.label,
    value: item.count,
    color: SENTIMENT_COLORS[item.label],
    display: `${item.count} · ${item.percent}%`,
  }));

  return (
    <section className="analytics-charts" aria-label="Analytics charts">
      <ChartCard title="Ward-wise grievances" subtitle="Clustered Pending, In Progress, and Resolved counts" wide>
        <SeriesLegend items={WARD_STATUS_SERIES} />
        <ClusteredWardColumnPlot data={wardData} />
      </ChartCard>

      <ChartCard title="Category-wise complaints" subtitle="Counts across the full grievance register" wide>
        {records ? <BarPlot data={categoryData} unit="complaints" /> : (
          <div className="chart-loading" aria-live="polite">
            {loadError ? 'Category data is unavailable.' : 'Loading grievance records…'}
          </div>
        )}
      </ChartCard>

      <ChartCard title="Grievance status distribution" subtitle={`${status.total} total grievances`}>
        <CirclePlot segments={statusSegments} type="pie" />
      </ChartCard>

      <ChartCard title="Sentiment analysis" subtitle={`${sentimentTotal} recorded responses`}>
        <CirclePlot segments={sentimentSegments} type="doughnut" totalLabel="responses" />
      </ChartCard>

      {records ? (
        <ChartCard title="Weekly grievance trend" subtitle="Eight weeks through the latest logged complaint" wide>
          <LinePlot data={trendData} />
        </ChartCard>
      ) : loadError ? (
        <section className="card analytics-chart-error analytics-chart-wide" role="alert">
          <div>
            <h2>Trend data is unavailable</h2>
            <p>{loadError}</p>
          </div>
          <button className="btn ghost" onClick={() => setRetry((value) => value + 1)}>Retry</button>
        </section>
      ) : (
        <ChartCard title="Weekly grievance trend" subtitle="Eight weeks through the latest logged complaint" wide>
          <div className="chart-loading" aria-live="polite">Loading grievance records…</div>
        </ChartCard>
      )}
    </section>
  );
}
