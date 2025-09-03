"use client";
export function SkeletonResult(){
  return (
    <div className="rounded-2xl p-5 border border-white/12 bg-white/5 backdrop-blur animate-pulse">
      <div className="flex gap-3">
        <div className="w-28 h-20 bg-white/20 rounded-xl hidden sm:block" />
        <div className="grow space-y-2">
          <div className="h-3 w-1/3 bg-white/20 rounded" />
          <div className="h-5 w-2/3 bg-white/30 rounded" />
          <div className="h-4 w-full bg-white/20 rounded" />
        </div>
        <div className="w-24 h-9 bg-white/20 rounded-lg" />
      </div>
    </div>
  );
}
