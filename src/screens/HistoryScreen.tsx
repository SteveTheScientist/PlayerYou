import React, { useMemo, useState } from 'react';
import { useApp } from '../store/AppContext';
import { VideoItem } from '../components/media/MediaItems';
import { NextDialog } from '../components/ui/NextDialog';
import { formatDateTime } from '../utils/format';
import { ArrowLeft, History, MoreVertical, PauseCircle, PlayCircle, Trash2 } from 'lucide-react';

export const HistoryScreen: React.FC = () => {
  const {
    activeVideos,
    appPreferences,
    updateAppPreferences,
    clearWatchHistory,
    openPlayer,
    popRoute,
    showToast,
  } = useApp();

  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [confirmPauseOpen, setConfirmPauseOpen] = useState(false);

  const historyVideos = useMemo(() => {
    return activeVideos
      .filter((v) => {
        if (v.lastPlayedAt == null) return false;
        if (!appPreferences.includeNetworkWatchHistory && v.isNetwork) return false;
        return true;
      })
      .sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0));
  }, [activeVideos, appPreferences.includeNetworkWatchHistory]);

  const togglePauseHistory = () => {
    const nextPaused = !appPreferences.isHistoryPaused;
    updateAppPreferences({ isHistoryPaused: nextPaused });
    showToast(nextPaused ? 'Watch history paused' : 'Watch history resumed');
    setConfirmPauseOpen(false);
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between gap-2 px-3 sm:px-6 h-16 bg-[var(--np-surface-container)] shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={popRoute}
            className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center justify-center"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight">Watch History</h1>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center justify-center"
            aria-label="History options"
          >
            <MoreVertical className="w-5 h-5" />
          </button>

          {menuOpen && (
            <div
              className="absolute right-0 top-12 z-30 w-56 rounded-2xl bg-[var(--np-surface-container-high)] border border-[var(--np-outline-variant)]/40 shadow-xl py-1.5"
              onMouseLeave={() => setMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setConfirmPauseOpen(true);
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-[var(--np-surface-container-highest)] text-left"
              >
                {appPreferences.isHistoryPaused ? (
                  <>
                    <PlayCircle className="w-4 h-4 text-[var(--np-primary)]" />
                    <span>Resume Watch History</span>
                  </>
                ) : (
                  <>
                    <PauseCircle className="w-4 h-4 text-[var(--np-primary)]" />
                    <span>Pause Watch History</span>
                  </>
                )}
              </button>

              {historyVideos.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setConfirmClearOpen(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[var(--np-error)] hover:bg-[var(--np-error-container)]/30 text-left"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Clear Watch History</span>
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto rounded-t-3xl bg-[var(--np-bg)] px-3 sm:px-6 py-4 pb-16">
        <div className="max-w-4xl mx-auto space-y-4">
          {appPreferences.isHistoryPaused && (
            <div className="rounded-2xl bg-[var(--np-surface-container-low)] px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <PauseCircle className="w-5 h-5 text-[var(--np-primary)] shrink-0" />
                <p className="text-xs sm:text-sm text-[var(--np-on-surface-variant)]">
                  Watch history is currently paused. New playback progress is not recorded.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmPauseOpen(true)}
                className="text-xs font-semibold text-[var(--np-primary)] shrink-0 px-2 py-1"
              >
                Resume
              </button>
            </div>
          )}

          {historyVideos.length === 0 ? (
            <div className="py-20 text-center max-w-sm mx-auto">
              <History className="w-10 h-10 mx-auto mb-3 text-[var(--np-primary)] opacity-75" />
              <h2 className="text-lg font-semibold">No watch history</h2>
              <p className="text-sm text-[var(--np-on-surface-variant)] mt-1">
                Play a video from Media, Playlists, or Network to build your watch history.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-0.5">
              {historyVideos.map((video, idx) => (
                <div key={video.id} className="space-y-0">
                  <div className="px-2 pt-2 pb-1 text-[11px] font-medium text-[var(--np-on-surface-variant)] font-mono-tabular">
                    {video.lastPlayedAt ? `Played ${formatDateTime(video.lastPlayedAt)}` : ''}
                  </div>
                  <VideoItem
                    video={video}
                    preferences={appPreferences}
                    isRecentlyPlayed={idx === 0}
                    selected={false}
                    selectionMode={false}
                    isFirst={idx === 0}
                    isLast={idx === historyVideos.length - 1}
                    onClick={() => openPlayer(historyVideos, idx)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <NextDialog
        open={confirmPauseOpen}
        onClose={() => setConfirmPauseOpen(false)}
        title={appPreferences.isHistoryPaused ? 'Resume Watch History?' : 'Pause Watch History?'}
        actions={
          <>
            <button
              type="button"
              onClick={() => setConfirmPauseOpen(false)}
              className="px-4 py-2 rounded-full text-sm font-medium text-[var(--np-on-surface-variant)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={togglePauseHistory}
              className="px-5 py-2 rounded-full text-sm font-medium bg-[var(--np-primary)] text-[var(--np-on-primary)]"
            >
              {appPreferences.isHistoryPaused ? 'Resume' : 'Pause'}
            </button>
          </>
        }
      >
        <p className="text-sm text-[var(--np-on-surface-variant)]">
          {appPreferences.isHistoryPaused
            ? 'Resume recording newly watched videos and playback positions.'
            : 'Existing watch history will be kept, but newly played videos will not be added.'}
        </p>
      </NextDialog>

      <NextDialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title="Clear Watch History?"
        actions={
          <>
            <button
              type="button"
              onClick={() => setConfirmClearOpen(false)}
              className="px-4 py-2 rounded-full text-sm font-medium text-[var(--np-on-surface-variant)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                clearWatchHistory();
                setConfirmClearOpen(false);
              }}
              className="px-5 py-2 rounded-full text-sm font-medium bg-[var(--np-error)] text-[var(--np-on-error)]"
            >
              Clear History
            </button>
          </>
        }
      >
        <p className="text-sm text-[var(--np-on-surface-variant)]">
          Clear your entire watch history and saved resume timestamps? Your video files remain intact.
        </p>
      </NextDialog>
    </div>
  );
};
