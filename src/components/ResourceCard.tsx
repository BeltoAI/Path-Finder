"use client";
import { ExternalLink, BookmarkPlus, BookmarkCheck } from "lucide-react";
import React from "react";

export type Resource = {
  title: string;
  url: string;
  source: "Wikipedia" | "OpenAlex" | "DuckDuckGo" | "Internet Archive";
  snippet?: string;
  year?: string | number;
  authors?: string;
};

export function ResourceCard({
  r,
  selected,
  toggle
}: {
  r: Resource;
  selected: boolean;
  toggle: () => void;
}) {
  return (
    <div className="card group">
      <div className="flex items-start gap-4">
        <div className="grow">
          <div className="flex items-center gap-2 mb-1">
            <span className="tag">{r.source}</span>
            {r.year && <span className="tag">{r.year}</span>}
          </div>
          <div className="text-lg leading-snug">
            {r.title}
          </div>
          {r.authors && (
            <div className="text-sm opacity-80 mt-1">
              {r.authors}
            </div>
          )}
          {r.snippet && (
            <div className="text-sm opacity-80 mt-2">
              {r.snippet}
            </div>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          <a className="btn inline-flex items-center gap-2" href={r.url} target="_blank" rel="noreferrer">
            <ExternalLink className="w-4 h-4" /> Open
          </a>
          <button onClick={toggle} className="btn inline-flex items-center gap-2">
            {selected ? (
              <>
                <BookmarkCheck className="w-4 h-4" /> Added
              </>
            ) : (
              <>
                <BookmarkPlus className="w-4 h-4" /> Add
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
