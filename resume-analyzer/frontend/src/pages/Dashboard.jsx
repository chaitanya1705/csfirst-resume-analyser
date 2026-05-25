import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import ResumeCard from '../components/ResumeCard'
import SkeletonCard from '../components/SkeletonCard'
import EmptyState from '../components/EmptyState'
import { ToastContainer } from '../components/Toast'
import { useToast } from '../hooks/useToast'
import { listResumes } from '../api/client'

// ── Constants ──────────────────────────────────────────────────────────────────
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'name',   label: 'Name A–Z' },
  { value: 'skills', label: 'Most Skills' },
]

const EXP_FILTERS = [
  { value: 'all',    label: 'All Levels' },
  { value: 'entry',  label: 'Entry (0–1)',  min: 0, max: 1 },
  { value: 'mid',    label: 'Mid (2–3)',    min: 2, max: 3 },
  { value: 'senior', label: 'Senior (4+)',  min: 4, max: Infinity },
]

const TOP_SKILL_COUNT = 10

// ── Helpers ────────────────────────────────────────────────────────────────────
function expCount(resume) {
  return resume.experience?.length ?? 0
}

function topSkillsFromResumes(resumes) {
  const freq = {}
  for (const r of resumes) {
    for (const s of r.skills ?? []) {
      const k = s.trim()
      if (k) freq[k] = (freq[k] || 0) + 1
    }
  }
  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, TOP_SKILL_COUNT)
    .map(([skill]) => skill)
}

// ── Sub-components ─────────────────────────────────────────────────────────────
function FilterChip({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1 rounded-full text-xs font-medium border transition-all whitespace-nowrap ${
        active
          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
          : 'bg-white text-gray-600 border-gray-200 hover:border-indigo-300 hover:text-indigo-700'
      }`}
    >
      {label}
    </button>
  )
}

function ResultsBadge({ count, total }) {
  if (count === total) return null
  return (
    <span className="text-xs text-gray-500">
      Showing <span className="font-semibold text-gray-800">{count}</span> of {total}
    </span>
  )
}

export default function Dashboard() {
  const [resumes, setResumes]       = useState([])
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState(null)
  const [search, setSearch]         = useState('')
  const [sort, setSort]             = useState('newest')
  const [expFilter, setExpFilter]   = useState('all')
  const [activeSkills, setActiveSkills] = useState(new Set())
  const { toasts, toast, dismiss }  = useToast()

  useEffect(() => {
    listResumes()
      .then(({ data }) => setResumes(data))
      .catch(() => setError('Could not reach the backend. Is it running?'))
      .finally(() => setLoading(false))
  }, [])

  const handleDeleted = (id) => {
    setResumes((prev) => prev.filter((r) => r.id !== id))
    toast('Resume deleted.', 'info')
  }

  const toggleSkill = (skill) =>
    setActiveSkills((prev) => {
      const next = new Set(prev)
      next.has(skill) ? next.delete(skill) : next.add(skill)
      return next
    })

  const topSkills = useMemo(() => topSkillsFromResumes(resumes), [resumes])

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    const expDef = EXP_FILTERS.find((f) => f.value === expFilter) ?? EXP_FILTERS[0]

    let list = resumes.filter((r) => {
      // text search
      if (q && !(
        r.name?.toLowerCase().includes(q) ||
        r.email?.toLowerCase().includes(q) ||
        r.skills?.some((s) => s.toLowerCase().includes(q)) ||
        r.summary?.toLowerCase().includes(q)
      )) return false

      // experience level
      if (expFilter !== 'all') {
        const n = expCount(r)
        if (n < expDef.min || n > expDef.max) return false
      }

      // skill chips
      if (activeSkills.size > 0) {
        const rSkills = new Set((r.skills ?? []).map((s) => s.toLowerCase()))
        for (const s of activeSkills) {
          if (!rSkills.has(s.toLowerCase())) return false
        }
      }

      return true
    })

    if (sort === 'newest') list.sort((a, b) => new Date(b.uploaded_at) - new Date(a.uploaded_at))
    if (sort === 'oldest') list.sort((a, b) => new Date(a.uploaded_at) - new Date(b.uploaded_at))
    if (sort === 'name')   list.sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''))
    if (sort === 'skills') list.sort((a, b) => (b.skills?.length ?? 0) - (a.skills?.length ?? 0))

    return list
  }, [resumes, search, sort, expFilter, activeSkills])

  const hasFilters = search || expFilter !== 'all' || activeSkills.size > 0

  const clearFilters = () => {
    setSearch('')
    setExpFilter('all')
    setActiveSkills(new Set())
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            Resume Dashboard
          </h1>
          <p className="text-gray-500 mt-0.5 text-sm">
            {resumes.length} candidate{resumes.length !== 1 ? 's' : ''} analysed
          </p>
        </div>
        <Link
          to="/upload"
          className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-sm transition-colors self-start sm:self-auto"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Upload Resume
        </Link>
      </div>

      {/* ── Search + sort bar ────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <div className="relative flex-1">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
            fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search name, email, skill, or summary…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-9 py-2.5 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
          {search && (
            <button onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value)}
          className="border border-gray-300 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent cursor-pointer">
          {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      {/* ── Filter chip rows ──────────────────────────────────────────────── */}
      <div className="space-y-2 mb-5">
        {/* Experience filter */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-medium text-gray-400 uppercase tracking-wide w-16">Level</span>
          {EXP_FILTERS.map((f) => (
            <FilterChip
              key={f.value}
              label={f.label}
              active={expFilter === f.value}
              onClick={() => setExpFilter(f.value)}
            />
          ))}
        </div>

        {/* Skill filter chips */}
        {topSkills.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-medium text-gray-400 uppercase tracking-wide w-16">Skills</span>
            {topSkills.map((skill) => (
              <FilterChip
                key={skill}
                label={skill}
                active={activeSkills.has(skill)}
                onClick={() => toggleSkill(skill)}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── Active filter summary + clear ─────────────────────────────────── */}
      <div className="flex items-center justify-between mb-5 min-h-[20px]">
        <ResultsBadge count={filtered.length} total={resumes.length} />
        {hasFilters && (
          <button onClick={clearFilters}
            className="text-xs text-indigo-600 hover:underline font-medium flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            Clear filters
          </button>
        )}
      </div>

      {/* ── Body ──────────────────────────────────────────────────────────── */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : error ? (
        <EmptyState
          title="Backend unreachable"
          description={error}
          icon={
            <svg className="w-7 h-7 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={
            <svg className="w-7 h-7 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          }
          title={resumes.length === 0 ? 'No resumes yet' : 'No matches'}
          description={
            resumes.length === 0
              ? 'Upload your first resume to get started.'
              : 'Try adjusting your search or filters.'
          }
          action={
            resumes.length === 0 ? (
              <Link to="/upload"
                className="bg-indigo-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-indigo-700 transition-colors">
                Upload a Resume
              </Link>
            ) : hasFilters ? (
              <button onClick={clearFilters}
                className="text-sm text-indigo-600 font-medium hover:underline">
                Clear all filters
              </button>
            ) : null
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {filtered.map((r, i) => (
            <div
              key={r.id}
              className="card-enter opacity-0"
              style={{ animationDelay: `${Math.min(i * 50, 400)}ms`, animationFillMode: 'forwards' }}
            >
              <ResumeCard resume={r} onDeleted={handleDeleted} />
            </div>
          ))}
        </div>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </div>
  )
}
