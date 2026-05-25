import { useState } from 'react'
import { deleteResume } from '../api/client'
import SkillTag from './SkillTag'

const SKILL_PREVIEW = 6

// ── Avatar ─────────────────────────────────────────────────────────────────────
const GRADIENTS = [
  'from-indigo-500 to-violet-500',
  'from-violet-500 to-fuchsia-500',
  'from-sky-500 to-indigo-500',
  'from-emerald-500 to-teal-500',
  'from-rose-500 to-pink-500',
  'from-amber-500 to-orange-500',
]

function Avatar({ name }) {
  const initials = name
    ? name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
    : '?'
  const g = GRADIENTS[(name?.charCodeAt(0) ?? 0) % GRADIENTS.length]
  return (
    <div className={`w-14 h-14 bg-gradient-to-br ${g} rounded-2xl flex-shrink-0 flex items-center justify-center shadow-sm`}>
      <span className="text-white text-base font-bold tracking-tight">{initials}</span>
    </div>
  )
}

// ── Small icon row item ────────────────────────────────────────────────────────
function ContactRow({ icon, value, href }) {
  if (!value) return null
  const content = (
    <span className="flex items-center gap-1.5 text-sm text-gray-500 min-w-0">
      <span className="flex-shrink-0 text-gray-400">{icon}</span>
      <span className="truncate">{value}</span>
    </span>
  )
  return href ? <a href={href} onClick={(e) => e.stopPropagation()}>{content}</a> : content
}

// ── Section label ──────────────────────────────────────────────────────────────
function SectionLabel({ children }) {
  return (
    <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
      {children}
    </p>
  )
}

// ── Experience badge ───────────────────────────────────────────────────────────
function ExpBadge({ count }) {
  if (!count) return null
  const label = count === 1 ? '1 role' : `${count} roles`
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100 px-2.5 py-0.5 rounded-full">
      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
      {label}
    </span>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function ResumeCard({ resume, onDeleted }) {
  const [expanded, setExpanded]       = useState(false)
  const [showAllSkills, setShowAll]   = useState(false)
  const [deleting, setDeleting]       = useState(false)

  const handleDelete = async (e) => {
    e.stopPropagation()
    if (!confirm(`Delete ${resume.name || resume.filename}?`)) return
    setDeleting(true)
    try {
      await deleteResume(resume.id)
      onDeleted(resume.id)
    } catch {
      setDeleting(false)
    }
  }

  const date = new Date(resume.uploaded_at).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })

  const skills       = resume.skills ?? []
  const experience   = resume.experience ?? []
  const education    = resume.education ?? []
  const visibleSkills = showAllSkills ? skills : skills.slice(0, SKILL_PREVIEW)
  const hiddenCount   = skills.length - SKILL_PREVIEW

  return (
    <div className={`card flex flex-col transition-all duration-200 hover:shadow-card-md hover:-translate-y-0.5 ${
      expanded ? 'ring-1 ring-indigo-200' : ''
    }`}>

      {/* ── Card header ──────────────────────────────────────────────────── */}
      <div
        className="p-5 cursor-pointer select-none"
        onClick={() => setExpanded((v) => !v)}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-4 min-w-0">
            <Avatar name={resume.name} />
            <div className="min-w-0">
              <p className="font-semibold text-gray-900 text-base leading-tight truncate">
                {resume.name || 'Unknown Candidate'}
              </p>
              <div className="flex flex-col gap-0.5 mt-1">
                <ContactRow
                  icon={<svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>}
                  value={resume.email}
                  href={resume.email ? `mailto:${resume.email}` : undefined}
                />
                <ContactRow
                  icon={<svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>}
                  value={resume.phone}
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 flex-shrink-0 mt-0.5">
            <button
              onClick={handleDelete}
              disabled={deleting}
              title="Delete resume"
              className="p-1.5 rounded-lg text-gray-300 hover:bg-red-50 hover:text-red-500 transition-colors"
            >
              {deleting ? (
                <div className="w-3.5 h-3.5 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              )}
            </button>
            <svg
              className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>

        {/* Badges row */}
        <div className="flex flex-wrap items-center gap-1.5 mb-3">
          <ExpBadge count={experience.length} />
          {education.length > 0 && (
            <span className="text-xs font-medium bg-amber-50 text-amber-700 border border-amber-100 px-2.5 py-0.5 rounded-full">
              {education[0].degree || 'Degree'} {education[0].year ? `· ${education[0].year}` : ''}
            </span>
          )}
          <span className="text-xs text-gray-400 ml-auto">{date}</span>
        </div>

        {/* AI Summary */}
        {resume.summary && (
          <div className="bg-indigo-50/60 border border-indigo-100 rounded-xl px-4 py-3 mb-3">
            <p className="text-xs font-semibold text-indigo-600 mb-1.5 flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              AI Summary
            </p>
            <p className={`text-sm text-gray-600 leading-relaxed ${!expanded ? 'line-clamp-3' : ''}`}>
              {resume.summary}
            </p>
          </div>
        )}

        {/* Skills preview */}
        {skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 items-center">
            {visibleSkills.map((s, i) => <SkillTag key={i} skill={s} />)}
            {!showAllSkills && hiddenCount > 0 && (
              <button
                onClick={(e) => { e.stopPropagation(); setShowAll(true) }}
                className="text-xs text-indigo-600 font-medium hover:underline"
              >
                +{hiddenCount}
              </button>
            )}
            {skills.length > 0 && (
              <span className="text-xs text-gray-400 ml-auto">
                {skills.length} skill{skills.length !== 1 ? 's' : ''}
              </span>
            )}
          </div>
        )}
      </div>

      {/* ── Expanded body ─────────────────────────────────────────────────── */}
      {expanded && (
        <div className="border-t border-gray-100 px-5 pb-5 pt-4 space-y-5 animate-fade-in">

          {/* All skills */}
          {skills.length > 0 && (
            <div>
              <SectionLabel>Skills ({skills.length})</SectionLabel>
              <div className="flex flex-wrap gap-1.5">
                {skills.map((s, i) => <SkillTag key={i} skill={s} />)}
              </div>
            </div>
          )}

          {/* Experience timeline */}
          {experience.length > 0 && (
            <div>
              <SectionLabel>Experience</SectionLabel>
              <ol className="space-y-3.5 border-l-2 border-gray-100 pl-4 ml-1">
                {experience.map((w, i) => (
                  <li key={i} className="relative">
                    <div className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-indigo-200 border-2 border-white ring-1 ring-indigo-100" />
                    <p className="text-sm font-semibold text-gray-800 leading-tight">
                      {w.title || 'Role'}
                      {w.company && (
                        <span className="font-normal text-gray-500"> @ {w.company}</span>
                      )}
                    </p>
                    {w.duration && (
                      <p className="text-[11px] text-indigo-500 mt-0.5 font-medium">{w.duration}</p>
                    )}
                    {w.description && (
                      <p className="text-xs text-gray-500 mt-1 leading-relaxed">{w.description}</p>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Education */}
          {education.length > 0 && (
            <div>
              <SectionLabel>Education</SectionLabel>
              <div className="space-y-2.5">
                {education.map((e, i) => (
                  <div key={i} className="flex items-start gap-2.5">
                    <div className="w-7 h-7 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                      <svg className="w-3.5 h-3.5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{e.institution || '—'}</p>
                      <p className="text-xs text-gray-500">
                        {[e.degree, e.field, e.year].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
