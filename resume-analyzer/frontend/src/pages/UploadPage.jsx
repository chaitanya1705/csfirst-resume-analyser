import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import UploadZone from '../components/UploadZone'
import SkillTag from '../components/SkillTag'
import { ToastContainer } from '../components/Toast'
import { useToast } from '../hooks/useToast'
import { listResumes } from '../api/client'

// ── Feature cards ──────────────────────────────────────────────────────────────
const FEATURES = [
  {
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    color: 'bg-amber-100 text-amber-600',
    title: 'Instant extraction',
    desc: 'AI parses every field in under 15 seconds.',
  },
  {
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
      </svg>
    ),
    color: 'bg-violet-100 text-violet-600',
    title: 'AI candidate summary',
    desc: 'Auto-written 2–3 sentence profile for every resume.',
  },
  {
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
    color: 'bg-indigo-100 text-indigo-600',
    title: 'Skills analytics',
    desc: 'See which skills appear most across your candidate pool.',
  },
]

// ── Steps ──────────────────────────────────────────────────────────────────────
const STEPS = [
  { n: '01', title: 'Upload PDF',       desc: 'Drop or select any PDF resume.' },
  { n: '02', title: 'AI analysis',      desc: 'GPT-4o-mini extracts every field.' },
  { n: '03', title: 'Instant results',  desc: 'View structured data immediately.' },
]

// ── Recent upload mini-card ────────────────────────────────────────────────────
function RecentCard({ resume, delay }) {
  const skills = (resume.skills ?? []).slice(0, 3)
  const initials = resume.name
    ? resume.name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
    : '?'
  const gradients = ['from-indigo-500 to-violet-500', 'from-violet-500 to-pink-500',
                     'from-sky-500 to-indigo-500',    'from-emerald-500 to-teal-500']
  const g = gradients[(resume.name?.charCodeAt(0) ?? 0) % gradients.length]

  return (
    <div
      className="card p-4 flex items-start gap-3 card-enter opacity-0"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      <div className={`w-9 h-9 bg-gradient-to-br ${g} rounded-lg flex-shrink-0 flex items-center justify-center`}>
        <span className="text-white text-xs font-bold">{initials}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm text-gray-900 truncate">{resume.name || 'Unknown'}</p>
        {resume.email && <p className="text-xs text-gray-400 truncate">{resume.email}</p>}
        {skills.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {skills.map((s, i) => <SkillTag key={i} skill={s} size="xs" />)}
            {(resume.skills?.length ?? 0) > 3 && (
              <span className="text-xs text-gray-400 self-center">+{resume.skills.length - 3}</span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function UploadPage() {
  const [recent, setRecent] = useState([])
  const { toasts, toast, dismiss } = useToast()

  useEffect(() => {
    listResumes({ limit: 4 }).then(({ data }) => setRecent(data)).catch(() => {})
  }, [])

  const handleUploaded = (resume) => {
    setRecent((prev) => [resume, ...prev].slice(0, 4))
    toast(`${resume.name || resume.filename} analysed successfully!`, 'success')
  }

  return (
    <div className="relative overflow-hidden">
      {/* Decorative background blobs */}
      <div aria-hidden className="pointer-events-none select-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-200/40 rounded-full blur-3xl animate-blob" />
        <div className="absolute top-10 right-0 w-80 h-80 bg-violet-200/40 rounded-full blur-3xl animate-blob delay-300" />
        <div className="absolute bottom-0 left-1/2 w-64 h-64 bg-sky-200/30 rounded-full blur-3xl animate-blob delay-700" />
      </div>

      <div className="relative max-w-3xl mx-auto px-4 py-12 sm:py-16">

        {/* ── Hero ───────────────────────────────────────────────────────── */}
        <div className="text-center mb-10 animate-fade-up">
          <div className="inline-flex items-center gap-2 bg-white border border-indigo-100 text-indigo-700 text-xs font-semibold px-3.5 py-1.5 rounded-full mb-6 shadow-sm">
            <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse" />
            Powered by GPT-4o-mini
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 tracking-tight leading-tight">
            AI Resume Analysis,
            <br />
            <span className="gradient-text">Instant Insights</span>
          </h1>

          <p className="text-gray-500 mt-4 text-lg max-w-lg mx-auto leading-relaxed">
            Drop any PDF resume and get structured data — name, skills, experience,
            education, and an AI-generated candidate summary — in seconds.
          </p>
        </div>

        {/* ── Upload zone ─────────────────────────────────────��───────────── */}
        <div className="animate-fade-up delay-100">
          <UploadZone onUploaded={handleUploaded} />
        </div>

        {/* ── How it works steps ────────────────────────────���─────────────── */}
        <div className="mt-12 grid grid-cols-3 gap-4 animate-fade-up delay-200">
          {STEPS.map(({ n, title, desc }, i) => (
            <div key={i} className="text-center">
              <div className="w-10 h-10 bg-indigo-50 border-2 border-indigo-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                <span className="text-indigo-600 text-sm font-bold">{n}</span>
              </div>
              <p className="font-semibold text-gray-800 text-sm">{title}</p>
              <p className="text-gray-400 text-xs mt-0.5 leading-snug">{desc}</p>
            </div>
          ))}
        </div>

        {/* ── Feature cards ────────────────────────────────────────────────── */}
        <div className="mt-10 grid sm:grid-cols-3 gap-4 animate-fade-up delay-300">
          {FEATURES.map(({ icon, color, title, desc }) => (
            <div key={title} className="glass rounded-2xl p-4">
              <div className={`w-9 h-9 ${color} rounded-xl flex items-center justify-center mb-3`}>
                {icon}
              </div>
              <p className="font-semibold text-gray-800 text-sm">{title}</p>
              <p className="text-gray-500 text-xs mt-1 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>

        {/* ── Recent uploads ───────────────────────────────────────────────── */}
        {recent.length > 0 && (
          <div className="mt-14">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-semibold text-gray-700">Recently analysed</p>
              <Link to="/" className="text-sm text-indigo-600 font-medium hover:underline">
                View all →
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {recent.map((r, i) => (
                <RecentCard key={r.id} resume={r} delay={i * 80} />
              ))}
            </div>
          </div>
        )}
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </div>
  )
}
