export default function SkeletonCard() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white animate-pulse">
      <div className="h-44 w-full bg-slate-200" />
      <div className="p-5 space-y-3">
        <div className="h-3 w-20 rounded bg-slate-200" />
        <div className="h-5 w-3/4 rounded bg-slate-200" />
        <div className="h-4 w-full rounded bg-slate-100" />
        <div className="h-4 w-2/3 rounded bg-slate-100" />
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <div className="h-3 w-1/2 rounded bg-slate-100" />
          <div className="h-3 w-1/3 rounded bg-slate-100" />
        </div>
        <div className="h-9 w-full rounded-xl bg-slate-200 mt-2" />
      </div>
    </div>
  );
}
