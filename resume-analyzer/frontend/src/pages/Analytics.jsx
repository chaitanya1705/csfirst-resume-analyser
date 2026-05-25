import { useState, useEffect, useRef } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, AreaChart, Area,
} from 'recharts'
import StatCard from '../components/StatCard'
import EmptyState from '../components/EmptyState'
import SkeletonCard from '../components/SkeletonCard'
import { getAnalytics } from '../api/client'

const PALETTE = [
  '#6366f1','#8b5cf6','#a78bfa','#818cf8','#60a5fa',
  '#34d399','#f59e0b','#f87171','#fb923c','#4ade80',
  '#38bdf8','#e879f9','#f472b6','#a3e635','#fbbf24',
]

// ── Animated counter ───────────────────────────────────────────────────────────
function useCounter(target, duration = 800) {
  const [value, setValue] = useState(0)
  const raf = useRef(null)

  useEffect(() => {
    if (target === 0) return
    const start = performance.now()
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(eased * target * 10) / 10)
      if (progress < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [target, duration])

  return value
}

function AnimatedStat({ target, decimals = 0 }) {
  const v = useCounter(target)
  return <>{decimals ? v.toFixed(1) : Math.round(v)}</>
}

// ── Custom tooltips ────────────────────────────────────────────────────────────
function BarTip({ active, payload }) {
  if (!active || !payload?.length) return null
  return (
    <div className="glass rounded-xl shadow-card-md px-4 py-2.5 text-sm">
      <p className="font-semibold text-gray-800">{payload[0].payload.skill}</p>
      <p className="text-indigo-600 text-xs mt-0.5">
        {payload[0].value} resume{payload[0].value !== 1 ? 's' : ''}
      </p>
    </div>
  )
}

function AreaTip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const dt = new Date(label)
  const formatted = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  return (
    <div className="glass rounded-xl shadow-card-md px-4 py-2.5 text-sm">
      <p className="text-gray-500 text-xs">{formatted}</p>
      <p className="font-semibold text-indigo-700 mt-0.5">
        {payload[0].value} upload{payload[0].value !== 1 ? 's' : ''}
      </p>
    </div>
  )
}

export default function Analytics() {
  const [data, setData]     = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]   = useState(null)

  useEffect(() => {
    getAnalytics()
      .then(({ data }) => setData(data))
      .catch(() => setError('Could not load analytics. Is the backend running?'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="h-8 w-48 skeleton rounded-xl mb-2" />
          <div className="h-4 w-72 skeleton rounded-full" />
        </div>
        <div className="grid grid-cols-3 gap-4 mb-8">
          {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <EmptyState
          title="Failed to load analytics"
          description={error}
          icon={
            <svg className="w-7 h-7 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
      </div>
    )
  }

  const hasSkills   = data?.top_skills?.length > 0
  const hasTimeline = data?.uploads_by_date?.length > 0
  const maxSkillCount = data?.top_skills?.[0]?.count ?? 1

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">

      {/* Header */}
      <div className="mb-8 animate-fade-up">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Analytics</h1>
        <p className="text-gray-500 mt-1 text-sm">Aggregated insights across your resume database</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8 animate-fade-up delay-100">
        <StatCard
          accent="indigo"
          label="Total Resumes"
          sub="uploaded all time"
          value={<AnimatedStat target={data?.total_resumes ?? 0} />}
          icon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          }
        />
        <StatCard
          accent="violet"
          label="Avg Skills / Resume"
          sub="AI-extracted skills"
          value={<AnimatedStat target={data?.avg_skills_per_resume ?? 0} decimals={1} />}
          icon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          }
        />
        <StatCard
          accent="emerald"
          label="Unique Skills"
          sub="across all candidates"
          value={<AnimatedStat target={data?.top_skills?.length ?? 0} />}
          icon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          }
        />
      </div>

      {/* Bar chart */}
      <div className="card p-6 mb-6 animate-fade-up delay-200">
        <h2 className="text-base font-semibold text-gray-800">Top Skills Frequency</h2>
        <p className="text-xs text-gray-400 mb-6 mt-0.5">How often each skill appears across uploaded resumes</p>
        {!hasSkills ? (
          <EmptyState title="No skill data yet" description="Upload some resumes to see skill analytics." />
        ) : (
          <ResponsiveContainer width="100%" height={340}>
            <BarChart data={data.top_skills} margin={{ top: 4, right: 8, left: -16, bottom: 80 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="skill" tick={{ fontSize: 11, fill: '#6b7280' }}
                angle={-42} textAnchor="end" interval={0} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#9ca3af' }}
                tickLine={false} axisLine={false} />
              <Tooltip content={<BarTip />} cursor={{ fill: '#f5f3ff', radius: 6 }} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={44}>
                {data.top_skills.map((_, i) => (
                  <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Two-column: breakdown + timeline */}
      <div className="grid lg:grid-cols-2 gap-6 animate-fade-up delay-300">

        {/* Horizontal skill breakdown */}
        {hasSkills && (
          <div className="card p-6">
            <h2 className="text-base font-semibold text-gray-800">Skill Breakdown</h2>
            <p className="text-xs text-gray-400 mt-0.5 mb-5">Relative frequency of top skills</p>
            <div className="space-y-2.5">
              {data.top_skills.map((item, i) => {
                const pct = Math.round((item.count / maxSkillCount) * 100)
                return (
                  <div key={i} className="flex items-center gap-3">
                    <span className="w-24 text-xs text-gray-600 truncate text-right">{item.skill}</span>
                    <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: PALETTE[i % PALETTE.length],
                          transitionDelay: `${i * 40}ms`,
                        }}
                      />
                    </div>
                    <span className="w-5 text-xs text-gray-400 font-medium tabular-nums">{item.count}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Upload activity area chart */}
        <div className="card p-6">
          <h2 className="text-base font-semibold text-gray-800">Upload Activity</h2>
          <p className="text-xs text-gray-400 mt-0.5 mb-5">Daily resume uploads over time</p>
          {!hasTimeline ? (
            <EmptyState title="No upload history" description="Upload resumes to see activity." />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={data.uploads_by_date} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9ca3af' }}
                  tickLine={false} axisLine={false} interval="preserveStartEnd"
                  tickFormatter={(d) => {
                    const dt = new Date(d)
                    return `${dt.getMonth() + 1}/${dt.getDate()}`
                  }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#9ca3af' }}
                  tickLine={false} axisLine={false} />
                <Tooltip content={<AreaTip />} />
                <Area type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2.5}
                  fill="url(#areaGrad)"
                  dot={{ r: 3, fill: '#6366f1', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#4f46e5', strokeWidth: 2, stroke: '#fff' }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  )
}
