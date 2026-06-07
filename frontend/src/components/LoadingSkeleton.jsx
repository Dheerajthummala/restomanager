import React from 'react';

export const CardSkeleton = ({ count = 4 }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col bg-slate-900/40 border border-slate-800/60 rounded-2xl overflow-hidden animate-pulse shadow-md h-[320px]"
        >
          {/* Image skeleton */}
          <div className="w-full aspect-video bg-slate-950/60" />
          
          {/* Info skeleton */}
          <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="h-4 bg-slate-800 rounded w-2/3" />
              <div className="space-y-1">
                <div className="h-3 bg-slate-800/60 rounded w-full" />
                <div className="h-3 bg-slate-800/60 rounded w-5/6" />
              </div>
            </div>
            
            {/* Price & Button skeleton */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-900/80">
              <div className="h-5 bg-slate-800 rounded w-1/4" />
              <div className="h-7 bg-slate-800 rounded w-1/3" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export const RowSkeleton = ({ rows = 5, cols = 5 }) => {
  return (
    <div className="w-full border border-slate-800 rounded-xl bg-slate-900/10 overflow-hidden animate-pulse">
      <div className="bg-slate-950/40 border-b border-slate-800 h-11 flex items-center px-4 justify-between gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-3 bg-slate-800 rounded flex-1" />
        ))}
      </div>
      <div className="divide-y divide-slate-800">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="p-4 flex justify-between items-center gap-4 h-14">
            {Array.from({ length: cols }).map((_, c) => (
              <div key={c} className="h-3.5 bg-slate-800/60 rounded flex-1" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export const StatsSkeleton = () => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 animate-pulse">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-5 flex items-center justify-between shadow-lg"
        >
          <div className="space-y-2 flex-1 mr-4">
            <div className="h-3 bg-slate-800 rounded w-1/2" />
            <div className="h-6 bg-slate-800 rounded w-3/4" />
            <div className="h-2.5 bg-slate-800/60 rounded w-2/3" />
          </div>
          <div className="w-12 h-12 bg-slate-850 rounded-xl flex-shrink-0" />
        </div>
      ))}
    </div>
  );
};
