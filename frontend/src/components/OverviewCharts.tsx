import { IconChartBar } from '@tabler/icons-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Shipment, ShipmentStatus } from '../types'

const statusLabel: Record<ShipmentStatus, string> = {
  READY: 'Ready',
  IN_TRANSIT: 'In transit',
  AT_HUB: 'At hub',
  DELAYED: 'Delayed',
  DELIVERED: 'Delivered',
}

const statusColors: Record<ShipmentStatus, string> = {
  READY: '#7e8c84',
  IN_TRANSIT: '#087957',
  AT_HUB: '#4f718f',
  DELAYED: '#ad5a13',
  DELIVERED: '#4c7d73',
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

export function OverviewCharts({
  shipments,
  averageProgress,
}: {
  shipments: Shipment[]
  averageProgress: number
}) {
  const statusData = (Object.keys(statusLabel) as ShipmentStatus[])
    .map((status) => ({
      status,
      label: statusLabel[status],
      value: shipments.filter((shipment) => shipment.status === status).length,
    }))
    .filter((item) => item.value > 0)
  const progressData = [...shipments]
    .sort((a, b) => b.progress - a.progress)
    .slice(0, 8)
    .map((shipment) => ({
      shipment: shipment.shipmentId,
      progress: shipment.progress,
    }))
  const carrierData = Array.from(
    shipments.reduce((map, shipment) => {
      const current = map.get(shipment.carrierName) ?? { loads: 0, value: 0 }
      current.loads += 1
      current.value += shipment.rate
      map.set(shipment.carrierName, current)
      return map
    }, new Map<string, { loads: number; value: number }>()),
  )
    .map(([carrier, values]) => ({ carrier, ...values }))
    .sort((a, b) => b.loads - a.loads || b.value - a.value)
    .slice(0, 6)

  return (
    <>
      <section className="analytics-grid" aria-label="Network analytics">
        <article className="analytics-panel progress-chart-panel">
          <header>
            <div><h2>Execution progress</h2><p>Most advanced loads in the current result set</p></div>
            <strong>{averageProgress}% <small>average</small></strong>
          </header>
          <div className="chart-frame" role="img" aria-label="Horizontal bar chart of shipment completion percentages">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={progressData} layout="vertical" margin={{ top: 8, right: 24, bottom: 8, left: 2 }}>
                <CartesianGrid horizontal={false} stroke="#dfe5df" />
                <XAxis type="number" domain={[0, 100]} tickFormatter={(value) => `${value}%`} tick={{ fontSize: 10, fill: '#6b766f' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="shipment" type="category" width={72} tick={{ fontSize: 10, fill: '#3e4a43', fontFamily: 'Cascadia Mono, Consolas, monospace' }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#edf3ef' }} formatter={(value) => [`${value}%`, 'Progress']} contentStyle={{ border: '1px solid #cdd5ce', borderRadius: 6, fontSize: 11 }} />
                <Bar dataKey="progress" fill="#087957" radius={[0, 3, 3, 0]} barSize={13} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="analytics-panel status-chart-panel">
          <header><div><h2>Shipment status</h2><p>Distribution across operating states</p></div><IconChartBar size={20} /></header>
          <div className="status-chart">
            <div className="donut-frame" role="img" aria-label="Donut chart of shipment status distribution">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="label" innerRadius={52} outerRadius={76} paddingAngle={2} stroke="none" isAnimationActive={false}>
                    {statusData.map((entry) => <Cell key={entry.status} fill={statusColors[entry.status]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ border: '1px solid #cdd5ce', borderRadius: 6, fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
              <span><b>{shipments.length}</b><small>loads</small></span>
            </div>
            <div className="chart-legend">
              {statusData.map((entry) => (
                <div key={entry.status}>
                  <i style={{ background: statusColors[entry.status] }} />
                  <span>{entry.label}</span>
                  <b>{entry.value}</b>
                </div>
              ))}
            </div>
          </div>
        </article>
      </section>

      <section className="analytics-panel carrier-panel">
        <header>
          <div><h2>Carrier workload</h2><p>Assigned loads by transport provider</p></div>
          <span>Top {carrierData.length} by assigned loads</span>
        </header>
        <div className="carrier-chart" role="img" aria-label="Bar chart of loads assigned to each carrier">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={carrierData} margin={{ top: 10, right: 12, bottom: 34, left: 0 }}>
              <CartesianGrid vertical={false} stroke="#dfe5df" />
              <XAxis dataKey="carrier" interval={0} angle={-18} textAnchor="end" height={54} tick={{ fontSize: 9, fill: '#59665f' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} width={28} tick={{ fontSize: 10, fill: '#6b766f' }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: '#edf3ef' }}
                formatter={(value, name) => [name === 'value' ? currency.format(Number(value)) : value, name === 'value' ? 'Freight value' : 'Loads']}
                contentStyle={{ border: '1px solid #cdd5ce', borderRadius: 6, fontSize: 11 }}
              />
              <Bar dataKey="loads" fill="#087957" radius={[3, 3, 0, 0]} maxBarSize={38} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </>
  )
}
