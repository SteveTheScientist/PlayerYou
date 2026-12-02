import React, { useRef, useState } from 'react';
import { useApp } from '../store/AppContext';
import { Playlist, PlaylistType } from '../types/models';
import { NextDialog } from '../components/ui/NextDialog';
import {
  Edit3,
  FileUp,
  Globe,
  ListPlus,
  ListVideo,
  MoreVertical,
  Plus,
  Trash2,
} from 'lucide-react';

export const PlaylistListScreen: React.FC = () => {
  const {
    playlists,
    videos,
    createLocalPlaylist,
    createM3UUrlPlaylist,
    createM3UFilePlaylist,
    renamePlaylist,
    deletePlaylist,
    pushRoute,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [createLocalOpen, setCreateLocalOpen] = useState(false);
  const [localName, setLocalName] = useState('');
  const [m3uUrlOpen, setM3uUrlOpen] = useState(false);
  const [m3uUrl, setM3uUrl] = useState('');
  const [m3uError, setM3uError] = useState<string | null>(null);
  const [m3uLoading, setM3uLoading] = useState(false);

  const [menuPlaylistId, setMenuPlaylistId] = useState<number | null>(null);
  const [renameTarget, setRenameTarget] = useState<Playlist | null>(null);
  const [renameText, setRenameText] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Playlist | null>(null);

  const handleM3UFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    createM3UFilePlaylist(file.name, text);
    e.target.value = '';
    setAddSheetOpen(false);
  };

  return (
    <div className="flex flex-col h-full">
      <input
        ref={fileInputRef}
        type="file"
        accept=".m3u,.m3u8,.txt"
        className="hidden"
        onChange={handleM3UFileChange}
      />

      <header className="flex items-center justify-between px-4 sm:px-6 h-16 bg-[var(--np-surface-container)] shrink-0">
        <h1 className="text-xl font-bold tracking-tight">Playlists</h1>
      </header>

      <div className="flex-1 overflow-y-auto rounded-t-3xl bg-[var(--np-bg)] px-3 sm:px-6 py-4 pb-28">
        <div className="max-w-4xl mx-auto">
          {playlists.length === 0 ? (
            <div className="py-20 text-center max-w-sm mx-auto">
              <ListVideo className="w-10 h-10 mx-auto mb-3 text-[var(--np-primary)] opacity-75" />
              <h2 className="text-lg font-semibold">No playlists yet</h2>
              <p className="text-sm text-[var(--np-on-surface-variant)] mt-1">
                Create a local playlist or import an M3U playlist from a URL or file.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-0.5">
              {playlists.map((pl, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === playlists.length - 1;
                const radiusClass = `${isFirst ? 'rounded-t-2xl' : 'rounded-t-md'} ${
                  isLast ? 'rounded-b-2xl' : 'rounded-b-md'
                }`;
                const firstUri = pl.items[0]?.uri;
                const firstThumb =
                  pl.items[0]?.tvgLogo || videos.find((v) => v.uriString === firstUri)?.thumbnailUrl;

                return (
                  <div
                    key={pl.id}
                    className={`relative flex items-center justify-between gap-3 px-4 py-3 ${radiusClass} bg-[var(--np-surface-container-low)] hover:bg-[var(--np-surface-container)] transition-colors`}
                  >
                    <button
                      type="button"
                      onClick={() => pushRoute({ name: 'PLAYLIST_DETAIL', playlistId: pl.id })}
                      className="flex items-center gap-3.5 flex-1 min-w-0 text-left"
                    >
                      <div className="w-16 aspect-[16/10] rounded-xl overflow-hidden bg-[var(--np-surface-container-high)] shrink-0 flex items-center justify-center">
                        {firstThumb ? (
                          <img
                            src={firstThumb}
                            alt={pl.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ListVideo className="w-6 h-6 text-[var(--np-primary)]" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="text-base font-medium truncate">{pl.name}</div>
                        <div className="text-xs text-[var(--np-on-surface-variant)] mt-0.5 font-mono-tabular">
                          {pl.items.length} video{pl.items.length === 1 ? '' : 's'} ·{' '}
                          {pl.type === PlaylistType.LOCAL
                            ? 'Local'
                            : pl.type === PlaylistType.M3U_URL
                              ? 'M3U URL'
                              : 'M3U File'}
                        </div>
                      </div>
                    </button>

                    <div className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => setMenuPlaylistId(menuPlaylistId === pl.id ? null : pl.id)}
                        className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center justify-center"
                        aria-label={`Actions for ${pl.name}`}
                      >
                        <MoreVertical className="w-5 h-5" />
                      </button>

                      {menuPlaylistId === pl.id && (
                        <div
                          className="absolute right-0 top-11 z-30 w-44 rounded-2xl bg-[var(--np-surface-container-high)] border border-[var(--np-outline-variant)]/40 shadow-xl py-1.5"
                          onMouseLeave={() => setMenuPlaylistId(null)}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setMenuPlaylistId(null);
                              setRenameTarget(pl);
                              setRenameText(pl.name);
                            }}
                            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-[var(--np-surface-container-highest)] text-left"
                          >
                            <Edit3 className="w-4 h-4" />
                            <span>Rename</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMenuPlaylistId(null);
                              setDeleteTarget(pl);
                            }}
                            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[var(--np-error)] hover:bg-[var(--np-error-container)]/30 text-left"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setAddSheetOpen(true)}
        aria-label="Add playlist"
        className="fixed right-5 bottom-24 md:bottom-6 z-30 w-14 h-14 rounded-2xl bg-[var(--np-primary-container)] text-[var(--np-on-primary-container)] shadow-lg flex items-center justify-center"
      >
        <Plus className="w-6 h-6" />
      </button>

      <NextDialog
        open={addSheetOpen}
        onClose={() => setAddSheetOpen(false)}
        title="Add Playlist"
      >
        <div className="space-y-1.5 pb-3">
          <button
            type="button"
            onClick={() => {
              setAddSheetOpen(false);
              setLocalName('');
              setCreateLocalOpen(true);
            }}
            className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl hover:bg-[var(--np-surface-container)] text-left"
          >
            <ListPlus className="w-5 h-5 text-[var(--np-primary)]" />
            <div>
              <div className="text-sm font-medium">Create Playlist</div>
              <div className="text-xs text-[var(--np-on-surface-variant)]">
                Assemble videos from your local library
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setAddSheetOpen(false);
              setM3uUrl('');
              setM3uError(null);
              setM3uUrlOpen(true);
            }}
            className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl hover:bg-[var(--np-surface-container)] text-left"
          >
            <Globe className="w-5 h-5 text-[var(--np-primary)]" />
            <div>
              <div className="text-sm font-medium">Import M3U URL</div>
              <div className="text-xs text-[var(--np-on-surface-variant)]">
                Fetch an online .m3u / .m3u8 playlist
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl hover:bg-[var(--np-surface-container)] text-left"
          >
            <FileUp className="w-5 h-5 text-[var(--np-primary)]" />
            <div>
              <div className="text-sm font-medium">Import M3U File</div>
              <div className="text-xs text-[var(--np-on-surface-variant)]">
                Parse a local .m3u or .m3u8 playlist file
              </div>
            </div>
          </button>
        </div>
      </NextDialog>

      <NextDialog
        open={createLocalOpen}
        onClose={() => setCreateLocalOpen(false)}
        title="New Playlist"
        actions={
          <>
            <button
              type="button"
              onClick={() => setCreateLocalOpen(false)}
              className="px-4 py-2 rounded-full text-sm font-medium text-[var(--np-on-surface-variant)]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!localName.trim()}
              onClick={() => {
                createLocalPlaylist(localName);
                setCreateLocalOpen(false);
              }}
              className="px-5 py-2 rounded-full text-sm font-medium bg-[var(--np-primary)] text-[var(--np-on-primary)] disabled:opacity-40"
            >
              Create
            </button>
          </>
        }
      >
        <input
          type="text"
          value={localName}
          onChange={(e) => setLocalName(e.target.value)}
          placeholder="Playlist name"
          autoFocus
          className="w-full px-4 py-3 rounded-2xl bg-[var(--np-surface-container)] border border-[var(--np-outline-variant)] text-sm focus:outline-none focus:border-[var(--np-primary)]"
        />
      </NextDialog>

      <NextDialog
        open={m3uUrlOpen}
        onClose={() => setM3uUrlOpen(false)}
        title="Import M3U URL"
        actions={
          <>
            <button
              type="button"
              onClick={() => setM3uUrlOpen(false)}
              className="px-4 py-2 rounded-full text-sm font-medium text-[var(--np-on-surface-variant)]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!m3uUrl.trim() || m3uLoading}
              onClick={async () => {
                setM3uLoading(true);
                setM3uError(null);
                const res = await createM3UUrlPlaylist(m3uUrl.trim());
                setM3uLoading(false);
                if (res.ok) {
                  setM3uUrlOpen(false);
                } else {
                  setM3uError(res.error || 'Import failed');
                }
              }}
              className="px-5 py-2 rounded-full text-sm font-medium bg-[var(--np-primary)] text-[var(--np-on-primary)] disabled:opacity-40"
            >
              {m3uLoading ? 'Importing...' : 'Import'}
            </button>
          </>
        }
      >
        <div className="space-y-2">
          <input
            type="url"
            value={m3uUrl}
            onChange={(e) => setM3uUrl(e.target.value)}
            placeholder="https://example.com/playlist.m3u8"
            autoFocus
            className="w-full px-4 py-3 rounded-2xl bg-[var(--np-surface-container)] border border-[var(--np-outline-variant)] text-sm focus:outline-none focus:border-[var(--np-primary)]"
          />
          {m3uError && <p className="text-xs text-[var(--np-error)]">{m3uError}</p>}
        </div>
      </NextDialog>

      <NextDialog
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title="Rename Playlist"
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
              disabled={!renameText.trim()}
              onClick={() => {
                if (renameTarget) renamePlaylist(renameTarget.id, renameText);
                setRenameTarget(null);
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
          autoFocus
          className="w-full px-4 py-3 rounded-2xl bg-[var(--np-surface-container)] border border-[var(--np-outline-variant)] text-sm focus:outline-none focus:border-[var(--np-primary)]"
        />
      </NextDialog>

      <NextDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Playlist?"
        actions={
          <>
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 rounded-full text-sm font-medium text-[var(--np-on-surface-variant)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (deleteTarget) deletePlaylist(deleteTarget.id);
                setDeleteTarget(null);
              }}
              className="px-5 py-2 rounded-full text-sm font-medium bg-[var(--np-error)] text-[var(--np-on-error)]"
            >
              Delete
            </button>
          </>
        }
      >
        <p className="text-sm text-[var(--np-on-surface-variant)]">
          Delete playlist "{deleteTarget?.name}"? Your video files will not be deleted.
        </p>
      </NextDialog>
    </div>
  );
};
