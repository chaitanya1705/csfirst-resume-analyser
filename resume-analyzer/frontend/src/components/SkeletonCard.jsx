export default function SkeletonCard() {
  return (
    <div className="card p-5 animate-pulse">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl skeleton flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3.5 skeleton rounded-full w-2/3" />
          <div className="h-2.5 skeleton rounded-full w-1/2" />
        </div>
      </div>
      <div className="space-y-2 mb-4">
        <div className="h-2.5 skeleton rounded-full" />
        <div className="h-2.5 skeleton rounded-full w-5/6" />
      </div>
      <div className="flex gap-1.5">
        <div className="h-5 w-12 skeleton rounded-full" />
        <div className="h-5 w-16 skeleton rounded-full" />
        <div className="h-5 w-10 skeleton rounded-full" />
        <div className="h-5 w-14 skeleton rounded-full" />
      </div>
    </div>
  )
}
