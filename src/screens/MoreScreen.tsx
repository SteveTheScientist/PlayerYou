import React, { useMemo, useRef } from 'react';
import { useApp } from '../store/AppContext';
import { formatDuration, getDisplayName, getPlayedPercentage } from '../utils/format';
import {
  ChevronRight,
  Clock,
  FileVideo,
  Film,
  History,
  Lock,
  PauseCircle,
  Play,
  Settings,
  Trash2,
} from 'lucide-react';

export const MoreScreen: React.FC = () => {
  const {
    activeVideos,
    hiddenVideos,
    trashedVideos,
    appPreferences,
    importLocalFiles,
    openPlayer,
    pushRoute,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const watchHistory = useMemo(() => {
    return activeVideos
      .filter((v) => {
        if (v.lastPlayedAt == null) return false;
        if (!appPreferences.includeNetworkWatchHistory && v.isNetwork) return false;
        return true;
      })
      .sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0))
      .slice(0, 8);
  }, [activeVideos, appPreferences.includeNetworkWatchHistory]);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const created = importLocalFiles(files);
    e.target.value = '';
    if (created.length > 0) {
      openPlayer(created, 0);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        multiple
        className="hidden"
        onChange={handleFilePick}
      />

      <header className="flex items-center justify-between px-4 sm:px-6 h-16 bg-[var(--np-surface-container)] shrink-0">
        <h1 className="text-xl font-bold tracking-tight">More</h1>
        <button
          type="button"
          onClick={() => pushRoute({ name: 'SETTINGS' })}
          className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center justify-center"
          aria-label="Settings"
        >
          <Settings className="w-5 h-5" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto rounded-t-3xl bg-[var(--np-bg)] px-3 sm:px-6 py-4 pb-28">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => pushRoute({ name: 'VAULT' })}
              className="flex items-center gap-3.5 p-4 rounded-2xl bg-[var(--np-surface-container-low)] hover:bg-[var(--np-surface-container)] transition-colors text-left"
            >
              <div className="w-11 h-11 rounded-2xl bg-[var(--np-primary-container)] text-[var(--np-on-primary-container)] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">Vault</div>
                <div className="text-xs text-[var(--np-on-surface-variant)] font-mono-tabular">
                  {hiddenVideos.length} hidden video{hiddenVideos.length === 1 ? '' : 's'}
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--np-on-surface-variant)]" />
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-3.5 p-4 rounded-2xl bg-[var(--np-surface-container-low)] hover:bg-[var(--np-surface-container)] transition-colors text-left"
            >
              <div className="w-11 h-11 rounded-2xl bg-[var(--np-secondary-container)] text-[var(--np-on-secondary-container)] flex items-center justify-center shrink-0">
                <FileVideo className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">Pick File</div>
                <div className="text-xs text-[var(--np-on-surface-variant)]">
                  Open local video
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--np-on-surface-variant)]" />
            </button>

            <button
              type="button"
              onClick={() => pushRoute({ name: 'TRASH' })}
              className="flex items-center gap-3.5 p-4 rounded-2xl bg-[var(--np-surface-container-low)] hover:bg-[var(--np-surface-container)] transition-colors text-left"
            >
              <div className="w-11 h-11 rounded-2xl bg-[var(--np-surface-container-high)] text-[var(--np-on-surface)] flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">Trash</div>
                <div className="text-xs text-[var(--np-on-surface-variant)] font-mono-tabular">
                  {trashedVideos.length} item{trashedVideos.length === 1 ? '' : 's'}
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--np-on-surface-variant)]" />
            </button>
          </div>

          <section>
            <div className="flex items-center justify-between px-1 mb-3">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[var(--np-primary)]" />
                <h2 className="text-sm font-semibold">Watch History</h2>
                {appPreferences.isHistoryPaused && (
                  <span className="inline-flex items-center gap-1 text-xs text-[var(--np-on-surface-variant)]">
                    <PauseCircle className="w-3.5 h-3.5" />
                    <span>Paused</span>
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => pushRoute({ name: 'HISTORY' })}
                className="text-xs font-semibold text-[var(--np-primary)] hover:underline px-2 py-1"
              >
                See All
              </button>
            </div>

            {watchHistory.length === 0 ? (
              <div className="rounded-2xl bg-[var(--np-surface-container-low)] p-8 text-center">
                <Clock className="w-8 h-8 mx-auto mb-2 text-[var(--np-primary)] opacity-75" />
                <p className="text-sm font-medium">
                  {appPreferences.isHistoryPaused
                    ? 'Watch history is paused'
                    : 'No recently played videos'}
                </p>
                <p className="text-xs text-[var(--np-on-surface-variant)] mt-1">
                  Videos you watch will appear here for quick resuming.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {watchHistory.map((video, idx) => {
                  const title = getDisplayName(video.nameWithExtension);
                  const playedRatio = getPlayedPercentage(video);
                  return (
                    <button
                      key={video.id}
                      type="button"
                      onClick={() => openPlayer(watchHistory, idx)}
                      className="group rounded-2xl bg-[var(--np-surface-container-low)] hover:bg-[var(--np-surface-container)] p-2.5 text-left transition-colors flex flex-col gap-2"
                    >
                      <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-[var(--np-surface-container-high)]">
                        {video.thumbnailUrl ? (
                          <img
                            src={video.thumbnailUrl}
                            alt={title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[var(--np-on-surface-variant)]">
                            <Film className="w-7 h-7" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center">
                          <Play className="w-7 h-7 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow" />
                        </div>
                        {video.duration > 0 && (
                          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/75 text-white text-[11px] font-mono-tabular leading-none">
                            {formatDuration(video.duration)}
                          </span>
                        )}
                        {playedRatio !== null && (
                          <div className="absolute inset-x-0 bottom-0 h-1 bg-black/40">
                            <div
                              className="h-full bg-[var(--np-primary)]"
                              style={{ width: `${Math.round(playedRatio * 100)}%` }}
                            />
                          </div>
                        )}
                      </div>
                      <div className="text-sm font-medium line-clamp-1 px-0.5">{title}</div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      <button
        type="button"
        onClick={() => pushRoute({ name: 'SETTINGS' })}
        aria-label="Open Settings"
        className="fixed right-5 bottom-24 md:bottom-6 z-30 w-14 h-14 rounded-2xl bg-[var(--np-primary-container)] text-[var(--np-on-primary-container)] shadow-lg flex items-center justify-center"
      >
        <Settings className="w-6 h-6" />
      </button>
    </div>
  );
};
