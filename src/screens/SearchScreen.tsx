import React, { useMemo, useState } from 'react';
import { useApp } from '../store/AppContext';
import { MediaLayoutMode } from '../types/models';
import { VideoItem } from '../components/media/MediaItems';
import { ArrowLeft, History, Search, X } from 'lucide-react';

export const SearchScreen: React.FC = () => {
  const {
    activeVideos,
    appPreferences,
    searchHistory,
    addSearchHistory,
    removeSearchHistory,
    clearSearchHistory,
    openPlayer,
    popRoute,
  } = useApp();

  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return activeVideos.filter(
      (v) =>
        v.nameWithExtension.toLowerCase().includes(q) ||
        v.parentPath.toLowerCase().includes(q),
    );
  }, [activeVideos, query]);

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center gap-3 px-4 sm:px-6 h-16 bg-[var(--np-surface-container)] shrink-0">
        <button
          type="button"
          onClick={popRoute}
          className="w-10 h-10 rounded-full bg-[var(--np-surface-container-high)] flex items-center justify-center shrink-0"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex-1 flex items-center relative max-w-2xl">
          <Search className="w-4 h-4 absolute left-4 text-[var(--np-on-surface-variant)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && query.trim()) {
                addSearchHistory(query);
              }
            }}
            placeholder="Search videos or folders..."
            autoFocus
            className="w-full pl-11 pr-10 py-2.5 rounded-full bg-[var(--np-surface-container-low)] border border-[var(--np-outline-variant)]/50 text-sm focus:outline-none focus:border-[var(--np-primary)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 w-7 h-7 rounded-full hover:bg-[var(--np-surface-container-high)] flex items-center justify-center"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto rounded-t-3xl bg-[var(--np-bg)] px-3 sm:px-6 py-4 pb-24">
        <div className="max-w-4xl mx-auto">
          {!query.trim() ? (
            searchHistory.length > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between px-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--np-on-surface-variant)]">
                    Recent Searches
                  </h2>
                  <button
                    type="button"
                    onClick={clearSearchHistory}
                    className="text-xs font-medium text-[var(--np-primary)]"
                  >
                    Clear All
                  </button>
                </div>
                <div className="flex flex-col gap-1">
                  {searchHistory.map((item) => (
                    <div
                      key={item}
                      className="flex items-center justify-between px-3 py-2.5 rounded-2xl hover:bg-[var(--np-surface-container-low)]"
                    >
                      <button
                        type="button"
                        onClick={() => setQuery(item)}
                        className="flex items-center gap-3 flex-1 text-left text-sm"
                      >
                        <History className="w-4 h-4 text-[var(--np-on-surface-variant)]" />
                        <span>{item}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSearchHistory(item)}
                        className="p-1.5 rounded-full hover:bg-[var(--np-surface-container-high)] text-[var(--np-on-surface-variant)]"
                        aria-label={`Remove ${item}`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-20 text-center text-sm text-[var(--np-on-surface-variant)]">
                Type a video title or folder name to search your library.
              </div>
            )
          ) : filtered.length === 0 ? (
            <div className="py-20 text-center">
              <div className="text-base font-medium">No matching videos</div>
              <p className="text-sm text-[var(--np-on-surface-variant)] mt-1">
                Try a different keyword for "{query}".
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-0.5">
              {filtered.map((video, idx) => (
                <VideoItem
                  key={video.id}
                  video={video}
                  preferences={appPreferences}
                  forceLayout={MediaLayoutMode.LIST}
                  isRecentlyPlayed={false}
                  selected={false}
                  selectionMode={false}
                  isFirst={idx === 0}
                  isLast={idx === filtered.length - 1}
                  onClick={() => {
                    addSearchHistory(query);
                    openPlayer(filtered, idx);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
