// Deterministically pick a colour family from the skill name so the same skill
// always gets the same colour across cards.
const PALETTES = [
  'bg-violet-100 text-violet-700',
  'bg-indigo-100 text-indigo-700',
  'bg-sky-100    text-sky-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100  text-amber-700',
  'bg-rose-100   text-rose-700',
  'bg-teal-100   text-teal-700',
  'bg-fuchsia-100 text-fuchsia-700',
]

function hash(str) {
  let h = 0
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0
  return h
}

export default function SkillTag({ skill, size = 'sm' }) {
  const cls = PALETTES[hash(skill) % PALETTES.length]
  const text = size === 'xs' ? 'text-xs' : 'text-xs'
  const pad  = size === 'xs' ? 'px-2 py-0.5' : 'px-2.5 py-1'
  return (
    <span className={`inline-block font-medium rounded-full ${text} ${pad} ${cls}`}>
      {skill}
    </span>
  )
}
