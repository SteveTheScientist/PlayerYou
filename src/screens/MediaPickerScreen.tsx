import React, { useMemo, useRef, useState } from 'react';
import { useApp } from '../store/AppContext';
import { Folder, MediaLayoutMode, MediaViewMode, Video } from '../types/models';
import {
  buildFoldersFromVideos,
  findClosestFolder,
  getDisplayName,
  getTreeLevel,
} from '../utils/format';
import { sortFolders, sortVideos } from '../utils/sort';
import { FolderItem, VideoItem } from '../components/media/MediaItems';
import { QuickSettingsDialog } from '../components/ui/QuickSettingsDialog';
import { NextDialog } from '../components/ui/NextDialog';
import { MediaInfoDialog } from '../components/ui/MediaInfoDialog';
import {
  ArrowLeft,
  CheckSquare,
  Edit3,
  FolderPlus,
  Info,
  ListPlus,
  Lock,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';

export const MediaPickerScreen: React.FC = () => {
  const {
    activeVideos,
    appPreferences,
    updateAppPreferences,
    recentlyPlayedVideo,
    importLocalFiles,
    renameVideo,
    deleteVideos,
    hideVideosToVault,
    playlists,
    createLocalPlaylist,
    addVideosToPlaylist,
    openPlayer,
    pushRoute,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [currentFolderPath, setCurrentFolderPath] = useState<string | null>(null);
  const [selectedVideoIds, setSelectedVideoIds] = useState<number[]>([]);
  const [selectedFolderPaths, setSelectedFolderPaths] = useState<string[]>([]);
  const [quickSettingsOpen, setQuickSettingsOpen] = useState(false);

  const [renameTarget, setRenameTarget] = useState<Video | null>(null);
  const [renameText, setRenameText] = useState('');
  const [infoTarget, setInfoTarget] = useState<Video | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [addToPlaylistOpen, setAddToPlaylistOpen] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');

  const selectionMode = selectedVideoIds.length > 0 || selectedFolderPaths.length > 0;

  const allFolders = useMemo(
    () => buildFoldersFromVideos(activeVideos, appPreferences.newVideoThresholdDays),
    [activeVideos, appPreferences.newVideoThresholdDays],
  );

  const activeFolderObj = useMemo(
    () => (currentFolderPath ? allFolders.find((f) => f.path === currentFolderPath) ?? null : null),
    [allFolders, currentFolderPath],
  );

  const recentFolderPath = useMemo(() => {
    if (!recentlyPlayedVideo) return null;
    return findClosestFolder(allFolders, recentlyPlayedVideo.path)?.path ?? null;
  }, [allFolders, recentlyPlayedVideo]);

  const displayedContent = useMemo<{ folders: Folder[]; videos: Video[] }>(() => {
    if (appPreferences.mediaViewMode === MediaViewMode.FILES) {
      return {
        folders: [],
        videos: sortVideos(activeVideos, appPreferences.sortBy, appPreferences.sortOrder),
      };
    }

    if (appPreferences.mediaViewMode === MediaViewMode.FOLDERS) {
      if (currentFolderPath) {
        const folderVideos = activeVideos.filter((v) => v.parentPath === currentFolderPath);
        return {
          folders: [],
          videos: sortVideos(folderVideos, appPreferences.sortBy, appPreferences.sortOrder),
        };
      }
      return {
        folders: sortFolders(allFolders, appPreferences.sortBy, appPreferences.sortOrder),
        videos: [],
      };
    }

    const level = getTreeLevel(
      activeVideos,
      currentFolderPath,
      appPreferences.newVideoThresholdDays,
      appPreferences.excludeFolders,
    );
    return {
      folders: sortFolders(level.folders, appPreferences.sortBy, appPreferences.sortOrder),
      videos: sortVideos(level.videos, appPreferences.sortBy, appPreferences.sortOrder),
    };
  }, [
    appPreferences.mediaViewMode,
    appPreferences.sortBy,
    appPreferences.sortOrder,
    appPreferences.newVideoThresholdDays,
    appPreferences.excludeFolders,
    activeVideos,
    allFolders,
    currentFolderPath,
  ]);

  const resolvedSelectedVideoIds = useMemo(() => {
    const ids = new Set<number>(selectedVideoIds);
    for (const fp of selectedFolderPaths) {
      for (const v of activeVideos) {
        if (v.parentPath === fp || v.parentPath.startsWith(`${fp}/`)) {
          ids.add(v.id);
        }
      }
    }
    return Array.from(ids);
  }, [selectedVideoIds, selectedFolderPaths, activeVideos]);

  const resolvedSelectedVideos = useMemo(
    () => activeVideos.filter((v) => resolvedSelectedVideoIds.includes(v.id)),
    [activeVideos, resolvedSelectedVideoIds],
  );

  const toggleVideoSelection = (id: number) => {
    setSelectedVideoIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const toggleFolderSelection = (path: string) => {
    setSelectedFolderPaths((prev) =>
      prev.includes(path) ? prev.filter((x) => x !== path) : [...prev, path],
    );
  };

  const clearSelection = () => {
    setSelectedVideoIds([]);
    setSelectedFolderPaths([]);
  };

  const selectAllVisible = () => {
    setSelectedVideoIds(displayedContent.videos.map((v) => v.id));
    setSelectedFolderPaths(displayedContent.folders.map((f) => f.path));
  };

  const handleBackFolder = () => {
    if (!currentFolderPath) return;
    if (appPreferences.mediaViewMode === MediaViewMode.TREE) {
      const parent = currentFolderPath.slice(0, currentFolderPath.lastIndexOf('/'));
      if (!parent || parent === '/Storage') {
        setCurrentFolderPath(null);
      } else {
        setCurrentFolderPath(parent);
      }
    } else {
      setCurrentFolderPath(null);
    }
  };

  const singleSelectedVideo =
    selectedFolderPaths.length === 0 && selectedVideoIds.length === 1
      ? activeVideos.find((v) => v.id === selectedVideoIds[0]) ?? null
      : null;

  const isGrid = appPreferences.mediaLayoutMode === MediaLayoutMode.GRID;

  return (
    <div className="flex flex-col h-full">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            importLocalFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />

      <header className="flex items-center justify-between px-4 sm:px-6 h-16 bg-[var(--np-surface-container)] shrink-0">
        {selectionMode ? (
          <>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={clearSelection}
                className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-high)] flex items-center justify-center"
                aria-label="Clear selection"
              >
                <X className="w-5 h-5" />
              </button>
              <span className="text-base font-semibold">
                {selectedVideoIds.length + selectedFolderPaths.length} selected
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={selectAllVisible}
                className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-high)] flex items-center justify-center"
                aria-label="Select all"
                title="Select all"
              >
                <CheckSquare className="w-5 h-5" />
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3 min-w-0">
              {currentFolderPath && (
                <button
                  type="button"
                  onClick={handleBackFolder}
                  className="w-10 h-10 rounded-full bg-[var(--np-surface-container-high)] flex items-center justify-center shrink-0"
                  aria-label="Navigate up"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
              )}
              <h1 className="text-xl font-bold tracking-tight truncate">
                {activeFolderObj?.name ||
                  (currentFolderPath ? currentFolderPath.split('/').pop() : 'Next Player')}
              </h1>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-high)] flex items-center justify-center text-[var(--np-on-surface)]"
                aria-label="Import local videos"
                title="Add local video files"
              >
                <Plus className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => pushRoute({ name: 'SEARCH' })}
                className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-high)] flex items-center justify-center text-[var(--np-on-surface)]"
                aria-label="Search library"
              >
                <Search className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setQuickSettingsOpen(true)}
                className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-high)] flex items-center justify-center text-[var(--np-on-surface)]"
                aria-label="Quick settings"
              >
                <SlidersHorizontal className="w-5 h-5" />
              </button>
            </div>
          </>
        )}
      </header>

      <div className="flex-1 overflow-y-auto rounded-t-3xl bg-[var(--np-bg)] px-3 sm:px-6 py-4 pb-28">
        <div className="max-w-6xl mx-auto">
          {displayedContent.folders.length === 0 && displayedContent.videos.length === 0 ? (
            <div className="py-20 text-center max-w-md mx-auto">
              <h2 className="text-lg font-semibold">No videos found</h2>
              <p className="text-sm text-[var(--np-on-surface-variant)] mt-1.5">
                Import local video files from your device or check excluded folders in Settings.
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-5 px-5 py-2.5 rounded-full bg-[var(--np-primary)] text-[var(--np-on-primary)] text-sm font-medium inline-flex items-center gap-2"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Add Local Videos</span>
              </button>
            </div>
          ) : (
            <div
              className={
                isGrid
                  ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3'
                  : 'flex flex-col gap-0.5'
              }
            >
              {displayedContent.folders.map((folder, idx) => {
                const totalItems = displayedContent.folders.length + displayedContent.videos.length;
                return (
                  <FolderItem
                    key={folder.path}
                    folder={folder}
                    preferences={appPreferences}
                    isRecentlyPlayed={
                      appPreferences.markLastPlayedMedia && recentFolderPath === folder.path
                    }
                    selected={selectedFolderPaths.includes(folder.path)}
                    selectionMode={selectionMode}
                    isFirst={idx === 0}
                    isLast={idx === totalItems - 1}
                    onClick={() => {
                      if (selectionMode) {
                        toggleFolderSelection(folder.path);
                      } else {
                        setCurrentFolderPath(folder.path);
                      }
                    }}
                    onLongPress={() => toggleFolderSelection(folder.path)}
                  />
                );
              })}

              {displayedContent.videos.map((video, idx) => {
                const globalIdx = displayedContent.folders.length + idx;
                const totalItems = displayedContent.folders.length + displayedContent.videos.length;
                return (
                  <VideoItem
                    key={video.id}
                    video={video}
                    preferences={appPreferences}
                    isRecentlyPlayed={
                      appPreferences.markLastPlayedMedia && recentlyPlayedVideo?.id === video.id
                    }
                    selected={selectedVideoIds.includes(video.id)}
                    selectionMode={selectionMode}
                    isFirst={globalIdx === 0}
                    isLast={globalIdx === totalItems - 1}
                    onClick={() => {
                      if (selectionMode) {
                        toggleVideoSelection(video.id);
                      } else {
                        openPlayer(displayedContent.videos, idx);
                      }
                    }}
                    onLongPress={() => toggleVideoSelection(video.id)}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      {!selectionMode && (recentlyPlayedVideo || displayedContent.videos.length > 0) && (
        <button
          type="button"
          onClick={() => {
            if (recentlyPlayedVideo) {
              const queue =
                displayedContent.videos.some((v) => v.id === recentlyPlayedVideo.id)
                  ? displayedContent.videos
                  : [recentlyPlayedVideo];
              const idx = Math.max(
                0,
                queue.findIndex((v) => v.id === recentlyPlayedVideo.id),
              );
              openPlayer(queue, idx);
            } else if (displayedContent.videos.length > 0) {
              openPlayer(displayedContent.videos, 0);
            }
          }}
          aria-label="Resume playback"
          className="fixed right-5 bottom-24 md:bottom-6 z-30 w-14 h-14 rounded-2xl bg-[var(--np-primary-container)] text-[var(--np-on-primary-container)] shadow-lg hover:shadow-xl transition-shadow flex items-center justify-center"
        >
          <Play className="w-6 h-6 fill-current" />
        </button>
      )}

      {selectionMode && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-30 bg-[var(--np-surface-container-high)] border border-[var(--np-outline-variant)]/50 rounded-full shadow-2xl px-3 py-1.5 flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              if (resolvedSelectedVideos.length > 0) {
                openPlayer(resolvedSelectedVideos, 0);
                clearSelection();
              }
            }}
            className="min-w-[44px] min-h-[44px] px-3 rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center gap-1.5 text-sm font-medium"
          >
            <Play className="w-4 h-4" />
            <span className="hidden sm:inline">Play</span>
          </button>

          <button
            type="button"
            onClick={() => setAddToPlaylistOpen(true)}
            className="min-w-[44px] min-h-[44px] px-3 rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center gap-1.5 text-sm font-medium"
          >
            <ListPlus className="w-4 h-4" />
            <span className="hidden sm:inline">Playlist</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (resolvedSelectedVideoIds.length > 0) {
                hideVideosToVault(resolvedSelectedVideoIds);
                clearSelection();
              }
            }}
            className="min-w-[44px] min-h-[44px] px-3 rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center gap-1.5 text-sm font-medium"
          >
            <Lock className="w-4 h-4" />
            <span className="hidden sm:inline">Hide</span>
          </button>

          {singleSelectedVideo && (
            <>
              <button
                type="button"
                onClick={() => {
                  setRenameTarget(singleSelectedVideo);
                  setRenameText(getDisplayName(singleSelectedVideo.nameWithExtension));
                }}
                className="min-w-[44px] min-h-[44px] px-3 rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center gap-1.5 text-sm font-medium"
              >
                <Edit3 className="w-4 h-4" />
                <span className="hidden sm:inline">Rename</span>
              </button>
              <button
                type="button"
                onClick={() => setInfoTarget(singleSelectedVideo)}
                className="min-w-[44px] min-h-[44px] px-3 rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center gap-1.5 text-sm font-medium"
              >
                <Info className="w-4 h-4" />
                <span className="hidden sm:inline">Info</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="min-w-[44px] min-h-[44px] px-3 rounded-full hover:bg-[var(--np-error-container)]/40 text-[var(--np-error)] flex items-center gap-1.5 text-sm font-medium"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">Trash</span>
          </button>
        </div>
      )}

      <QuickSettingsDialog
        open={quickSettingsOpen}
        onClose={() => setQuickSettingsOpen(false)}
        preferences={appPreferences}
        onUpdate={updateAppPreferences}
      />

      <MediaInfoDialog video={infoTarget} onClose={() => setInfoTarget(null)} />

      <NextDialog
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title="Rename Video"
        actions={
          <>
            <button
              type="button"
              onClick={() => setRenameTarget(null)}
              className="px-4 py-2 rounded-full text-sm font-medium text-[var(--np-on-surface-variant)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (renameTarget && renameText.trim()) {
                  renameVideo(renameTarget.id, renameText);
                  setRenameTarget(null);
                  clearSelection();
                }
              }}
              className="px-5 py-2 rounded-full text-sm font-medium bg-[var(--np-primary)] text-[var(--np-on-primary)]"
            >
              Save
            </button>
          </>
        }
      >
        <input
          type="text"
          value={renameText}
          onChange={(e) => setRenameText(e.target.value)}
          className="w-full px-4 py-3 rounded-2xl bg-[var(--np-surface-container)] border border-[var(--np-outline-variant)] text-sm focus:outline-none focus:border-[var(--np-primary)]"
          autoFocus
        />
      </NextDialog>

      <NextDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title="Move to Trash?"
        actions={
          <>
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(false)}
              className="px-4 py-2 rounded-full text-sm font-medium text-[var(--np-on-surface-variant)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                deleteVideos(resolvedSelectedVideoIds, false);
                setConfirmDeleteOpen(false);
                clearSelection();
              }}
              className="px-5 py-2 rounded-full text-sm font-medium bg-[var(--np-error)] text-[var(--np-on-error)]"
            >
              Move to Trash
            </button>
          </>
        }
      >
        <p className="text-sm text-[var(--np-on-surface-variant)]">
          Move {resolvedSelectedVideoIds.length} selected video
          {resolvedSelectedVideoIds.length === 1 ? '' : 's'} to Trash? You can restore them later from More &gt; Trash.
        </p>
      </NextDialog>

      <NextDialog
        open={addToPlaylistOpen}
        onClose={() => setAddToPlaylistOpen(false)}
        title="Add to Playlist"
      >
        <div className="space-y-3 pb-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              placeholder="New playlist name..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[var(--np-surface-container)] border border-[var(--np-outline-variant)] text-sm focus:outline-none focus:border-[var(--np-primary)]"
            />
            <button
              type="button"
              disabled={!newPlaylistName.trim()}
              onClick={() => {
                const uris = resolvedSelectedVideos.map((v) => v.uriString);
                createLocalPlaylist(newPlaylistName, uris);
                setNewPlaylistName('');
                setAddToPlaylistOpen(false);
                clearSelection();
              }}
              className="px-4 py-2 rounded-xl bg-[var(--np-primary)] text-[var(--np-on-primary)] text-sm font-medium disabled:opacity-40"
            >
              Create
            </button>
          </div>

          <div className="space-y-1 pt-2 border-t border-[var(--np-outline-variant)]/40">
            {playlists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => {
                  addVideosToPlaylist(
                    pl.id,
                    resolvedSelectedVideos.map((v) => v.uriString),
                  );
                  setAddToPlaylistOpen(false);
                  clearSelection();
                }}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl hover:bg-[var(--np-surface-container)] text-left"
              >
                <span className="text-sm font-medium">{pl.name}</span>
                <span className="text-xs text-[var(--np-on-surface-variant)] font-mono-tabular">
                  {pl.items.length} items
                </span>
              </button>
            ))}
          </div>
        </div>
      </NextDialog>
    </div>
  );
};
