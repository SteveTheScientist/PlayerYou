import React, { useState } from 'react';
import { useApp } from '../store/AppContext';
import { VideoItem } from '../components/media/MediaItems';
import { NextDialog } from '../components/ui/NextDialog';
import { ArrowLeft, CheckSquare, RotateCcw, Trash2, X } from 'lucide-react';

export const TrashScreen: React.FC = () => {
  const {
    trashedVideos,
    appPreferences,
    restoreTrashedVideos,
    deleteVideos,
    popRoute,
  } = useApp();

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [confirmPermanentOpen, setConfirmPermanentOpen] = useState(false);
  const [confirmEmptyOpen, setConfirmEmptyOpen] = useState(false);

  const selectionMode = selectedIds.length > 0;

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleRestoreSelected = () => {
    restoreTrashedVideos(selectedIds);
    setSelectedIds([]);
  };

  const handleDeleteSelectedPermanently = () => {
    deleteVideos(selectedIds, true);
    setSelectedIds([]);
    setConfirmPermanentOpen(false);
  };

  const handleEmptyTrash = () => {
    deleteVideos(
      trashedVideos.map((v) => v.id),
      true,
    );
    setSelectedIds([]);
    setConfirmEmptyOpen(false);
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between gap-2 px-3 sm:px-6 h-16 bg-[var(--np-surface-container)] shrink-0">
        {selectionMode ? (
          <>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center justify-center"
                aria-label="Clear selection"
              >
                <X className="w-5 h-5" />
              </button>
              <span className="text-base font-semibold font-mono-tabular">
                {selectedIds.length} selected
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedIds(trashedVideos.map((v) => v.id))}
                className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center justify-center"
                aria-label="Select all"
              >
                <CheckSquare className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleRestoreSelected}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium bg-[var(--np-secondary-container)] text-[var(--np-on-secondary-container)]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restore</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmPermanentOpen(true)}
                className="min-w-[44px] min-h-[44px] rounded-full text-[var(--np-error)] hover:bg-[var(--np-error-container)]/30 flex items-center justify-center"
                aria-label="Delete permanently"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={popRoute}
                className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center justify-center"
                aria-label="Back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight">Trash</h1>
            </div>

            {trashedVideos.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmEmptyOpen(true)}
                className="px-4 py-2 rounded-full text-sm font-medium text-[var(--np-error)] hover:bg-[var(--np-error-container)]/30"
              >
                Empty Trash
              </button>
            )}
          </>
        )}
      </header>

      <div className="flex-1 overflow-y-auto rounded-t-3xl bg-[var(--np-bg)] px-3 sm:px-6 py-4 pb-16">
        <div className="max-w-4xl mx-auto">
          {trashedVideos.length === 0 ? (
            <div className="py-20 text-center max-w-sm mx-auto">
              <Trash2 className="w-10 h-10 mx-auto mb-3 text-[var(--np-primary)] opacity-75" />
              <h2 className="text-lg font-semibold">Trash is empty</h2>
              <p className="text-sm text-[var(--np-on-surface-variant)] mt-1">
                Deleted videos appear here so you can restore them or remove them permanently.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[var(--np-on-surface-variant)] px-1">
                Select items to restore them back to your media library or delete them permanently.
              </p>
              <div className="flex flex-col gap-0.5">
                {trashedVideos.map((video, idx) => (
                  <VideoItem
                    key={video.id}
                    video={video}
                    preferences={appPreferences}
                    isRecentlyPlayed={false}
                    selected={selectedIds.includes(video.id)}
                    selectionMode={selectionMode}
                    isFirst={idx === 0}
                    isLast={idx === trashedVideos.length - 1}
                    onClick={() => toggleSelect(video.id)}
                    onLongPress={() => toggleSelect(video.id)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <NextDialog
        open={confirmPermanentOpen}
        onClose={() => setConfirmPermanentOpen(false)}
        title="Delete Permanently?"
        actions={
          <>
            <button
              type="button"
              onClick={() => setConfirmPermanentOpen(false)}
              className="px-4 py-2 rounded-full text-sm font-medium text-[var(--np-on-surface-variant)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteSelectedPermanently}
              className="px-5 py-2 rounded-full text-sm font-medium bg-[var(--np-error)] text-[var(--np-on-error)]"
            >
              Delete Forever
            </button>
          </>
        }
      >
        <p className="text-sm text-[var(--np-on-surface-variant)]">
          Permanently remove {selectedIds.length} selected video{selectedIds.length === 1 ? '' : 's'}? This cannot be undone.
        </p>
      </NextDialog>

      <NextDialog
        open={confirmEmptyOpen}
        onClose={() => setConfirmEmptyOpen(false)}
        title="Empty Trash?"
        actions={
          <>
            <button
              type="button"
              onClick={() => setConfirmEmptyOpen(false)}
              className="px-4 py-2 rounded-full text-sm font-medium text-[var(--np-on-surface-variant)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleEmptyTrash}
              className="px-5 py-2 rounded-full text-sm font-medium bg-[var(--np-error)] text-[var(--np-on-error)]"
            >
              Empty Trash
            </button>
          </>
        }
      >
        <p className="text-sm text-[var(--np-on-surface-variant)]">
          Permanently delete all {trashedVideos.length} item{trashedVideos.length === 1 ? '' : 's'} in Trash?
        </p>
      </NextDialog>
    </div>
  );
};
