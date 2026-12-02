import React, { useMemo, useState } from 'react';
import { useApp } from '../store/AppContext';
import { PlaylistItem, PlaylistType, Video } from '../types/models';
import { formatDateTime, formatDuration } from '../utils/format';
import { NextDialog } from '../components/ui/NextDialog';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  Check,
  Film,
  MoreVertical,
  Play,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';

interface PlaylistDetailScreenProps {
  playlistId: number;
}

export const PlaylistDetailScreen: React.FC<PlaylistDetailScreenProps> = ({ playlistId }) => {
  const {
    playlists,
    videos,
    removeItemFromPlaylist,
    reorderPlaylistItems,
    refreshPlaylist,
    markPlaylistItemPlayed,
    openPlayer,
    popRoute,
  } = useApp();

  const playlist = playlists.find((p) => p.id === playlistId) ?? null;

  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isReordering, setIsReordering] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<PlaylistItem | null>(null);
  const [menuItemId, setMenuItemId] = useState<number | null>(null);

  const visibleItems = useMemo(() => {
    if (!playlist) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return playlist.items;
    return playlist.items.filter((item) => {
      const title = (item.title || item.uri).toLowerCase();
      return title.includes(q) || item.uri.toLowerCase().includes(q);
    });
  }, [playlist, searchQuery]);

  if (!playlist) {
    return (
      <div className="flex flex-col h-full">
        <header className="flex items-center gap-3 px-4 h-16 bg-[var(--np-surface-container)]">
          <button
            type="button"
            onClick={popRoute}
            className="w-10 h-10 rounded-full bg-[var(--np-surface-container-high)] flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold">Playlist Unavailable</h1>
        </header>
        <div className="flex-1 flex items-center justify-center rounded-t-3xl bg-[var(--np-bg)] text-sm text-[var(--np-on-surface-variant)]">
          This playlist no longer exists.
        </div>
      </div>
    );
  }

  const resolveQueue = (): Video[] => {
    return playlist.items.map((item, idx) => {
      const existing = videos.find((v) => v.uriString === item.uri);
      if (existing) return existing;
      return {
        id: item.id || idx + 1,
        path: item.uri,
        parentPath: playlist.name,
        duration: item.duration > 0 ? item.duration * 1000 : 0,
        uriString: item.uri,
        nameWithExtension: (item.title || item.uri.split('/').pop() || 'Stream') + '.mp4',
        width: 1920,
        height: 1080,
        size: 0,
        playbackPosition: null,
        dateModified: Math.floor(Date.now() / 1000),
        dateAdded: Math.floor(Date.now() / 1000),
        thumbnailUrl: item.tvgLogo ?? undefined,
        isNetwork: item.uri.startsWith('http'),
        audioStreams: [],
        subtitleStreams: [],
      };
    });
  };

  const playAtItem = (item: PlaylistItem) => {
    const queue = resolveQueue();
    const index = playlist.items.findIndex((i) => i.id === item.id);
    markPlaylistItemPlayed(playlist.id, item.id);
    openPlayer(queue, Math.max(0, index), playlist.id);
  };

  const moveItem = (index: number, delta: number) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= playlist.items.length) return;
    const uris = playlist.items.map((i) => i.uri);
    const [removed] = uris.splice(index, 1);
    uris.splice(targetIdx, 0, removed);
    reorderPlaylistItems(playlist.id, uris);
  };

  const lastPlayedItem =
    playlist.items
      .filter((i) => i.lastPlayedAt != null)
      .sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0))[0] || playlist.items[0];

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between gap-3 px-4 sm:px-6 h-16 bg-[var(--np-surface-container)] shrink-0">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={popRoute}
            className="w-10 h-10 rounded-full bg-[var(--np-surface-container-high)] flex items-center justify-center shrink-0"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          {isSearching ? (
            <div className="flex-1 flex items-center relative max-w-md">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search playlist..."
                autoFocus
                className="w-full pl-4 pr-9 py-2 rounded-full bg-[var(--np-surface-container-low)] text-sm focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setIsSearching(false);
                  setSearchQuery('');
                }}
                className="absolute right-2 w-7 h-7 rounded-full flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <h1 className="text-xl font-bold truncate">{playlist.name}</h1>
          )}
        </div>

        {!isSearching && (
          <div className="flex items-center gap-1 shrink-0">
            {isReordering ? (
              <button
                type="button"
                onClick={() => setIsReordering(false)}
                className="min-w-[44px] min-h-[44px] px-3 rounded-full bg-[var(--np-primary)] text-[var(--np-on-primary)] flex items-center gap-1.5 text-sm font-medium"
              >
                <Check className="w-4 h-4" />
                <span>Done</span>
              </button>
            ) : (
              <>
                {playlist.type !== PlaylistType.LOCAL && (
                  <button
                    type="button"
                    onClick={async () => {
                      setIsRefreshing(true);
                      await refreshPlaylist(playlist.id);
                      setIsRefreshing(false);
                    }}
                    className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-high)] flex items-center justify-center"
                    aria-label="Refresh playlist"
                  >
                    <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsSearching(true)}
                  className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-high)] flex items-center justify-center"
                  aria-label="Search playlist"
                >
                  <Search className="w-5 h-5" />
                </button>
                {playlist.type === PlaylistType.LOCAL && playlist.items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setIsReordering(true)}
                    className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-high)] flex items-center justify-center"
                    aria-label="Reorder playlist"
                  >
                    <ArrowUpDown className="w-5 h-5" />
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </header>

      <div className="flex-1 overflow-y-auto rounded-t-3xl bg-[var(--np-bg)] px-3 sm:px-6 py-4 pb-28">
        <div className="max-w-4xl mx-auto">
          {playlist.type !== PlaylistType.LOCAL && playlist.lastRefreshedAt && (
            <p className="text-xs text-[var(--np-on-surface-variant)] px-2 mb-3">
              Last refreshed: {formatDateTime(playlist.lastRefreshedAt)}
            </p>
          )}

          {playlist.items.length === 0 ? (
            <div className="py-20 text-center">
              <div className="text-lg font-semibold">This playlist is empty</div>
              <p className="text-sm text-[var(--np-on-surface-variant)] mt-1">
                Select videos from your library and add them to this playlist.
              </p>
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="py-16 text-center text-sm text-[var(--np-on-surface-variant)]">
              No matching videos found in playlist.
            </div>
          ) : (
            <div className="flex flex-col gap-0.5">
              {visibleItems.map((item, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === visibleItems.length - 1;
                const radiusClass = `${isFirst ? 'rounded-t-2xl' : 'rounded-t-md'} ${
                  isLast ? 'rounded-b-2xl' : 'rounded-b-md'
                }`;
                const matchedVideo = videos.find((v) => v.uriString === item.uri);
                const thumb = item.tvgLogo || matchedVideo?.thumbnailUrl;
                const displayTitle =
                  item.title ||
                  matchedVideo?.nameWithExtension.replace(/\.[^/.]+$/, '') ||
                  item.uri.split('/').pop() ||
                  item.uri;

                return (
                  <div
                    key={item.id}
                    className={`relative flex items-center gap-3.5 px-3 py-2.5 ${radiusClass} bg-[var(--np-surface-container-low)] hover:bg-[var(--np-surface-container)] transition-colors`}
                  >
                    <button
                      type="button"
                      onClick={() => !isReordering && playAtItem(item)}
                      className="flex items-center gap-3.5 flex-1 min-w-0 text-left"
                    >
                      <div className="w-24 aspect-[16/10] rounded-xl overflow-hidden bg-[var(--np-surface-container-high)] shrink-0 relative flex items-center justify-center">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={displayTitle}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Film className="w-6 h-6 text-[var(--np-on-surface-variant)]/50" />
                        )}
                        {item.duration > 0 && (
                          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-mono-tabular">
                            {formatDuration(item.duration * 1000)}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm sm:text-base font-medium line-clamp-2">
                          {displayTitle}
                        </div>
                        <div className="text-xs text-[var(--np-on-surface-variant)] truncate mt-0.5 font-mono-tabular">
                          {matchedVideo?.parentPath || item.groupTitle || item.uri}
                        </div>
                      </div>
                    </button>

                    {isReordering ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveItem(idx, -1)}
                          className="w-9 h-9 rounded-full hover:bg-[var(--np-surface-container-highest)] disabled:opacity-30 flex items-center justify-center"
                          aria-label="Move up"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === visibleItems.length - 1}
                          onClick={() => moveItem(idx, 1)}
                          className="w-9 h-9 rounded-full hover:bg-[var(--np-surface-container-highest)] disabled:opacity-30 flex items-center justify-center"
                          aria-label="Move down"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      playlist.type === PlaylistType.LOCAL && (
                        <div className="relative shrink-0">
                          <button
                            type="button"
                            onClick={() => setMenuItemId(menuItemId === item.id ? null : item.id)}
                            className="min-w-[40px] min-h-[40px] rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center justify-center"
                            aria-label="Item actions"
                          >
                            <MoreVertical className="w-5 h-5" />
                          </button>
                          {menuItemId === item.id && (
                            <div
                              className="absolute right-0 top-11 z-30 w-40 rounded-2xl bg-[var(--np-surface-container-high)] border border-[var(--np-outline-variant)]/40 shadow-xl py-1.5"
                              onMouseLeave={() => setMenuItemId(null)}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setMenuItemId(null);
                                  setRemoveTarget(item);
                                }}
                                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[var(--np-error)] hover:bg-[var(--np-error-container)]/30 text-left"
                              >
                                <Trash2 className="w-4 h-4" />
                                <span>Remove</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {!isSearching && !isReordering && lastPlayedItem && (
        <button
          type="button"
          onClick={() => playAtItem(lastPlayedItem)}
          aria-label="Play playlist"
          className="fixed right-5 bottom-24 md:bottom-6 z-30 w-14 h-14 rounded-2xl bg-[var(--np-primary-container)] text-[var(--np-on-primary-container)] shadow-lg flex items-center justify-center"
        >
          <Play className="w-6 h-6 fill-current" />
        </button>
      )}

      <NextDialog
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        title="Remove Video?"
        actions={
          <>
            <button
              type="button"
              onClick={() => setRemoveTarget(null)}
              className="px-4 py-2 rounded-full text-sm font-medium text-[var(--np-on-surface-variant)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (removeTarget) removeItemFromPlaylist(playlist.id, removeTarget.uri);
                setRemoveTarget(null);
              }}
              className="px-5 py-2 rounded-full text-sm font-medium bg-[var(--np-error)] text-[var(--np-on-error)]"
            >
              Remove
            </button>
          </>
        }
      >
        <p className="text-sm text-[var(--np-on-surface-variant)]">
          Remove "{removeTarget?.title || removeTarget?.uri}" from "{playlist.name}"?
        </p>
      </NextDialog>
    </div>
  );
};
