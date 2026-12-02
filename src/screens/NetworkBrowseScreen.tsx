import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from '../store/AppContext';
import {
  MediaLayoutMode,
  NetworkConnection,
  NetworkFile,
  NetworkProtocol,
  Video,
} from '../types/models';
import { sortNetworkFiles } from '../utils/sort';
import { formatDate, formatDuration, formatFileSize, getPlayedPercentage } from '../utils/format';
import { QuickSettingsDialog } from '../components/ui/QuickSettingsDialog';
import {
  ArrowLeft,
  ChevronRight,
  Film,
  Folder as FolderIcon,
  FolderOpen,
  LayoutGrid,
  List,
  Play,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';

interface NetworkBrowseScreenProps {
  connectionId: number;
  initialPath: string;
}

const VIDEO_EXT_RE = /\.(mp4|m4v|mkv|webm|mov|avi|ts|m3u8|ogg|ogv)$/i;

function buildWebDavUrl(conn: NetworkConnection, subPath: string): string {
  const scheme = conn.useHttps ? 'https' : 'http';
  const defaultPort = conn.useHttps ? 443 : 80;
  const portPart = conn.port && conn.port !== defaultPort ? `:${conn.port}` : '';
  const basePath = conn.path ? (conn.path.startsWith('/') ? conn.path : `/${conn.path}`) : '';
  const combined = `${basePath}${subPath}`.replace(/\/+/g, '/');
  return `${scheme}://${conn.host}${portPart}${combined || '/'}`;
}

function parseWebDavXml(xmlText: string, requestUrl: string): NetworkFile[] {
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  const responses = Array.from(doc.getElementsByTagNameNS('*', 'response'));
  if (responses.length === 0) return [];

  const reqPath = new URL(requestUrl).pathname.replace(/\/+$/, '') || '/';
  const results: NetworkFile[] = [];

  for (const res of responses) {
    const hrefEl = res.getElementsByTagNameNS('*', 'href')[0];
    const href = hrefEl?.textContent?.trim();
    if (!href) continue;

    let itemUrl: URL;
    try {
      itemUrl = new URL(href, requestUrl);
    } catch {
      continue;
    }

    const cleanPath = itemUrl.pathname.replace(/\/+$/, '') || '/';
    if (cleanPath === reqPath) continue;

    const isCollection = res.getElementsByTagNameNS('*', 'collection').length > 0 || href.endsWith('/');
    const decodedName = decodeURIComponent(cleanPath.split('/').filter(Boolean).pop() || '');
    if (!decodedName) continue;
    if (!isCollection && !VIDEO_EXT_RE.test(decodedName)) continue;

    const sizeEl = res.getElementsByTagNameNS('*', 'getcontentlength')[0];
    const modEl = res.getElementsByTagNameNS('*', 'getlastmodified')[0];
    const size = sizeEl?.textContent ? Number.parseInt(sizeEl.textContent, 10) || 0 : 0;
    const modified = modEl?.textContent ? Date.parse(modEl.textContent) || null : null;

    results.push({
      name: decodedName,
      path: cleanPath,
      isDirectory: isCollection,
      size,
      modified,
      streamUrl: isCollection ? undefined : itemUrl.toString(),
    });
  }

  return results;
}

export const NetworkBrowseScreen: React.FC<NetworkBrowseScreenProps> = ({
  connectionId,
  initialPath,
}) => {
  const {
    networkConnections,
    videos,
    appPreferences,
    updateAppPreferences,
    popRoute,
    openPlayer,
  } = useApp();

  const [currentPath, setCurrentPath] = useState(initialPath);
  const [quickOpen, setQuickOpen] = useState(false);
  const [entries, setEntries] = useState<NetworkFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const connection = useMemo(
    () => networkConnections.find((c) => c.id === connectionId),
    [networkConnections, connectionId],
  );

  const loadDirectory = useCallback(async () => {
    if (!connection) {
      setEntries([]);
      setErrorMsg('Connection not found.');
      return;
    }

    if (connection.protocol !== NetworkProtocol.WEBDAV) {
      setEntries([]);
      setErrorMsg(
        `Direct ${connection.protocol} browsing requires raw TCP sockets, which web browsers do not support. Use WebDAV over HTTP/HTTPS or open a direct stream URL.`,
      );
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    const url = buildWebDavUrl(connection, currentPath);

    try {
      const headers: Record<string, string> = { Depth: '1' };
      if (connection.username || connection.password) {
        headers.Authorization = `Basic ${btoa(`${connection.username}:${connection.password}`)}`;
      }
      const res = await fetch(url, { method: 'PROPFIND', headers });
      if (!res.ok && res.status !== 207) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }
      const text = await res.text();
      setEntries(parseWebDavXml(text, url));
    } catch (err) {
      setEntries([]);
      setErrorMsg(
        err instanceof Error
          ? `Could not connect to WebDAV server (${err.message}). Verify host reachability and CORS headers.`
          : 'Could not connect to WebDAV server.',
      );
    } finally {
      setLoading(false);
    }
  }, [connection, currentPath]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  const sortedEntries = useMemo(
    () =>
      sortNetworkFiles(
        entries,
        appPreferences.networkSortBy,
        appPreferences.networkSortOrder,
      ),
    [entries, appPreferences.networkSortBy, appPreferences.networkSortOrder],
  );

  const fileEntries = useMemo(
    () => sortedEntries.filter((entry) => !entry.isDirectory),
    [sortedEntries],
  );

  const toVideoObject = (entry: NetworkFile, idx: number): Video => {
    const uri = entry.streamUrl || '';
    const existing = videos.find((v) => v.uriString === uri);
    if (existing) {
      return { ...existing, isNetwork: true };
    }
    return {
      id: Date.now() + idx,
      path: `${connection?.name ?? 'Network'}${entry.path}`,
      parentPath: `${connection?.name ?? 'Network'}${currentPath || '/'}`,
      duration: entry.duration ?? 0,
      uriString: uri,
      nameWithExtension: entry.name,
      width: 1920,
      height: 1080,
      size: entry.size,
      playbackPosition: null,
      dateModified: entry.modified ? Math.floor(entry.modified / 1000) : Math.floor(Date.now() / 1000),
      dateAdded: Math.floor(Date.now() / 1000),
      format: entry.name.split('.').pop()?.toUpperCase() || 'Stream',
      thumbnailUrl: entry.thumbnailUrl,
      isNetwork: true,
      audioStreams: [
        {
          index: 1,
          title: 'Network Audio',
          codecName: 'AAC',
          language: 'und',
          channelCount: 2,
          sampleRate: 48000,
          bitrate: 192000,
        },
      ],
      subtitleStreams: [],
    };
  };

  const handleOpenEntry = (entry: NetworkFile) => {
    if (entry.isDirectory) {
      setCurrentPath(entry.path);
      return;
    }
    const queue = fileEntries.map((f, idx) => toVideoObject(f, idx));
    const clickedIdx = fileEntries.findIndex((f) => f.path === entry.path);
    openPlayer(queue, Math.max(0, clickedIdx));
  };

  const handleNavigateBack = () => {
    if (currentPath) {
      const idx = currentPath.lastIndexOf('/');
      setCurrentPath(idx > 0 ? currentPath.slice(0, idx) : '');
    } else {
      popRoute();
    }
  };

  const breadcrumbs = currentPath.split('/').filter(Boolean);
  const isGrid = appPreferences.networkMediaLayoutMode === MediaLayoutMode.GRID;

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between gap-2 px-3 sm:px-6 h-16 bg-[var(--np-surface-container)] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={handleNavigateBack}
            className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center justify-center shrink-0"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight truncate">
              {connection?.name ?? 'Network Share'}
            </h1>
            <p className="text-xs text-[var(--np-on-surface-variant)] truncate font-mono-tabular">
              {connection ? `${connection.protocol} · ${connection.host}` : 'Remote Directory'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={loadDirectory}
            className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center justify-center"
            aria-label="Refresh directory"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() =>
              updateAppPreferences({
                networkMediaLayoutMode: isGrid ? MediaLayoutMode.LIST : MediaLayoutMode.GRID,
              })
            }
            className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center justify-center"
            aria-label={isGrid ? 'Switch to list layout' : 'Switch to grid layout'}
          >
            {isGrid ? <List className="w-5 h-5" /> : <LayoutGrid className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => setQuickOpen(true)}
            className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center justify-center"
            aria-label="Network display settings"
          >
            <SlidersHorizontal className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto rounded-t-3xl bg-[var(--np-bg)] px-3 sm:px-6 py-4 pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-2 text-xs text-[var(--np-on-surface-variant)]">
            <button
              type="button"
              onClick={() => setCurrentPath('')}
              className={`px-2.5 py-1 rounded-full font-medium shrink-0 ${
                currentPath === ''
                  ? 'bg-[var(--np-secondary-container)] text-[var(--np-on-secondary-container)]'
                  : 'hover:bg-[var(--np-surface-container)]'
              }`}
            >
              Root
            </button>
            {breadcrumbs.map((segment, i) => {
              const targetPath = `/${breadcrumbs.slice(0, i + 1).join('/')}`;
              const isLast = i === breadcrumbs.length - 1;
              return (
                <React.Fragment key={targetPath}>
                  <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                  <button
                    type="button"
                    onClick={() => setCurrentPath(targetPath)}
                    className={`px-2.5 py-1 rounded-full font-medium shrink-0 ${
                      isLast
                        ? 'bg-[var(--np-secondary-container)] text-[var(--np-on-secondary-container)]'
                        : 'hover:bg-[var(--np-surface-container)]'
                    }`}
                  >
                    {segment}
                  </button>
                </React.Fragment>
              );
            })}
          </div>

          {loading ? (
            <div className="py-20 text-center text-sm text-[var(--np-on-surface-variant)]">
              Connecting to {connection?.host}...
            </div>
          ) : errorMsg ? (
            <div className="py-16 text-center max-w-md mx-auto">
              <FolderOpen className="w-10 h-10 mx-auto mb-3 text-[var(--np-primary)] opacity-75" />
              <h2 className="text-base font-semibold">Directory Unavailable</h2>
              <p className="text-sm text-[var(--np-on-surface-variant)] mt-1.5">{errorMsg}</p>
              <button
                type="button"
                onClick={popRoute}
                className="mt-5 px-5 py-2 rounded-full text-sm font-medium bg-[var(--np-secondary-container)] text-[var(--np-on-secondary-container)]"
              >
                Back to Network
              </button>
            </div>
          ) : sortedEntries.length === 0 ? (
            <div className="py-20 text-center max-w-sm mx-auto">
              <FolderOpen className="w-10 h-10 mx-auto mb-3 text-[var(--np-primary)] opacity-75" />
              <h2 className="text-lg font-semibold">Directory is empty</h2>
              <p className="text-sm text-[var(--np-on-surface-variant)] mt-1">
                No folders or supported video files were found in this directory.
              </p>
            </div>
          ) : (
            <div
              className={
                isGrid
                  ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3'
                  : 'flex flex-col gap-0.5'
              }
            >
              {sortedEntries.map((entry, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === sortedEntries.length - 1;
                const radiusClass = isGrid
                  ? 'rounded-2xl'
                  : `${isFirst ? 'rounded-t-2xl' : 'rounded-t-md'} ${
                      isLast ? 'rounded-b-2xl' : 'rounded-b-md'
                    }`;

                if (entry.isDirectory) {
                  return (
                    <button
                      key={entry.path}
                      type="button"
                      onClick={() => handleOpenEntry(entry)}
                      className={`w-full text-left transition-colors bg-[var(--np-surface-container-low)] hover:bg-[var(--np-surface-container)] ${radiusClass} ${
                        isGrid
                          ? 'p-4 flex flex-col items-center text-center gap-2.5'
                          : 'px-4 py-3 flex items-center gap-4'
                      }`}
                    >
                      <div
                        className={`rounded-2xl bg-[var(--np-surface-container-high)] text-[var(--np-primary)] flex items-center justify-center shrink-0 ${
                          isGrid ? 'w-14 h-12' : 'w-11 h-10'
                        }`}
                      >
                        <FolderIcon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1 w-full">
                        <div className="text-sm sm:text-base font-medium truncate">{entry.name}</div>
                        <div className="text-xs text-[var(--np-on-surface-variant)] mt-0.5 font-mono-tabular">
                          {entry.modified ? formatDate(entry.modified) : 'Folder'}
                        </div>
                      </div>
                    </button>
                  );
                }

                const matchedVideo = entry.streamUrl
                  ? videos.find((v) => v.uriString === entry.streamUrl)
                  : undefined;
                const playedRatio = matchedVideo ? getPlayedPercentage(matchedVideo) : null;

                return (
                  <button
                    key={entry.path}
                    type="button"
                    onClick={() => handleOpenEntry(entry)}
                    className={`group w-full text-left transition-colors bg-[var(--np-surface-container-low)] hover:bg-[var(--np-surface-container)] ${radiusClass} ${
                      isGrid
                        ? 'p-2.5 flex flex-col gap-2'
                        : 'px-3.5 py-2.5 flex items-center gap-3.5'
                    }`}
                  >
                    <div
                      className={`relative overflow-hidden bg-[var(--np-surface-container-high)] shrink-0 ${
                        isGrid ? 'w-full aspect-video rounded-xl' : 'w-28 aspect-[16/10] rounded-xl'
                      }`}
                    >
                      {entry.thumbnailUrl ? (
                        <img
                          src={entry.thumbnailUrl}
                          alt={entry.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[var(--np-on-surface-variant)]">
                          <Film className="w-6 h-6" />
                        </div>
                      )}
                      {entry.duration && entry.duration > 0 && (
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/75 text-white text-[11px] font-mono-tabular leading-none">
                          {formatDuration(entry.duration)}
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

                    <div className="min-w-0 flex-1">
                      <div className="text-sm sm:text-base font-medium leading-snug line-clamp-2">
                        {entry.name}
                      </div>
                      <div className="text-xs text-[var(--np-on-surface-variant)] mt-1 font-mono-tabular truncate">
                        {[
                          entry.size > 0 ? formatFileSize(entry.size) : null,
                          entry.modified ? formatDate(entry.modified) : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </div>

                    {!isGrid && (
                      <Play className="w-4 h-4 text-[var(--np-primary)] shrink-0 opacity-75 group-hover:opacity-100" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <QuickSettingsDialog
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        preferences={appPreferences}
        onUpdate={updateAppPreferences}
        networkMode
      />
    </div>
  );
};
