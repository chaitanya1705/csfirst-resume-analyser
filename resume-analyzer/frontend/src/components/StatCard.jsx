export default function StatCard({ label, value, sub, icon, accent = 'indigo' }) {
  const accents = {
    indigo:  'bg-indigo-50  text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber:   'bg-amber-50   text-amber-600',
    violet:  'bg-violet-50  text-violet-600',
  }
  const cls = accents[accent] ?? accents.indigo

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex items-center gap-4">
      {icon && (
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${cls}`}>
          {icon}
        </div>
      )}
      <div>
        <p className="text-2xl font-bold text-gray-900 tabular-nums">{value}</p>
        <p className="text-sm font-medium text-gray-600 leading-tight">{label}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}
