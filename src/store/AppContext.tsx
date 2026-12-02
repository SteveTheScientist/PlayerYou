import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ApplicationPreferences,
  NetworkConnection,
  PlayerPreferences,
  PlayerSession,
  Playlist,
  PlaylistItem,
  PlaylistType,
  RouteView,
  SettingsSection,
  ThemeConfig,
  TopLevelTab,
  Video,
} from '../types/models';
import {
  DEFAULT_APP_PREFERENCES,
  DEFAULT_PLAYER_PREFERENCES,
} from '../data/seedLibrary';
import { parseM3U, toPlaylistItems } from '../utils/m3uParser';
import { getExtension } from '../utils/format';

const STORAGE_KEYS = {
  APP_PREFS: 'np_app_prefs_v1',
  PLAYER_PREFS: 'np_player_prefs_v1',
  VIDEOS: 'np_videos_v1',
  PLAYLISTS: 'np_playlists_v1',
  NETWORK: 'np_network_v1',
  SEARCH_HISTORY: 'np_search_history_v1',
  VAULT_PIN: 'np_vault_pin_v1',
  VAULT_BIOMETRIC: 'np_vault_bio_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues
  }
}

export interface ToastMessage {
  id: number;
  text: string;
}

interface AppContextValue {
  appPreferences: ApplicationPreferences;
  playerPreferences: PlayerPreferences;
  updateAppPreferences: (patch: Partial<ApplicationPreferences>) => void;
  updatePlayerPreferences: (patch: Partial<PlayerPreferences>) => void;
  resetAllPreferences: () => void;
  exportSettingsJson: () => string;
  importSettingsJson: (raw: string) => { ok: boolean; error?: string };

  videos: Video[];
  activeVideos: Video[];
  hiddenVideos: Video[];
  trashedVideos: Video[];
  recentlyPlayedVideo: Video | null;
  importLocalFiles: (files: FileList | File[]) => Video[];
  renameVideo: (videoId: number, newNameWithoutExt: string) => void;
  deleteVideos: (videoIds: number[], permanently: boolean) => void;
  restoreTrashedVideos: (videoIds: number[]) => void;
  hideVideosToVault: (videoIds: number[]) => void;
  unhideVideosFromVault: (videoIds: number[]) => void;
  recordPlaybackProgress: (videoUri: string, positionMs: number, durationMs: number, completed?: boolean) => void;
  clearWatchHistory: () => void;

  playlists: Playlist[];
  createLocalPlaylist: (name: string, initialVideoUris?: string[]) => Playlist;
  createM3UUrlPlaylist: (url: string) => Promise<{ ok: boolean; error?: string }>;
  createM3UFilePlaylist: (name: string, content: string) => Playlist;
  renamePlaylist: (playlistId: number, name: string) => void;
  deletePlaylist: (playlistId: number) => void;
  addVideosToPlaylist: (playlistId: number, videoUris: string[]) => void;
  removeItemFromPlaylist: (playlistId: number, itemUri: string) => void;
  reorderPlaylistItems: (playlistId: number, orderedUris: string[]) => void;
  refreshPlaylist: (playlistId: number) => Promise<void>;
  markPlaylistItemPlayed: (playlistId: number, itemId: number) => void;

  networkConnections: NetworkConnection[];
  saveNetworkConnection: (conn: Omit<NetworkConnection, 'id'> & { id?: number }) => NetworkConnection;
  deleteNetworkConnection: (id: number) => void;

  searchHistory: string[];
  addSearchHistory: (query: string) => void;
  removeSearchHistory: (query: string) => void;
  clearSearchHistory: () => void;

  vaultPin: string | null;
  vaultBiometricEnabled: boolean;
  setVaultPin: (pin: string) => void;
  setVaultBiometricEnabled: (enabled: boolean) => void;

  activeTab: TopLevelTab;
  routeStack: RouteView[];
  currentRoute: RouteView;
  switchTab: (tab: TopLevelTab) => void;
  pushRoute: (route: RouteView) => void;
  popRoute: () => void;
  openSettingsSection: (section: SettingsSection) => void;

  playerSession: PlayerSession | null;
  openPlayer: (queue: Video[], startIndex?: number, playlistId?: number, startFromBeginning?: boolean) => void;
  openExternalUrlInPlayer: (url: string, title?: string) => void;
  closePlayer: () => void;
  setPlayerIndex: (index: number) => void;

  toast: ToastMessage | null;
  showToast: (text: string) => void;
  dismissToast: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [appPreferences, setAppPreferences] = useState<ApplicationPreferences>(() => ({
    ...DEFAULT_APP_PREFERENCES,
    ...readStorage<Partial<ApplicationPreferences>>(STORAGE_KEYS.APP_PREFS, {}),
  }));

  const [playerPreferences, setPlayerPreferences] = useState<PlayerPreferences>(() => ({
    ...DEFAULT_PLAYER_PREFERENCES,
    ...readStorage<Partial<PlayerPreferences>>(STORAGE_KEYS.PLAYER_PREFS, {}),
  }));

  const [videos, setVideos] = useState<Video[]>(() => {
    const stored = readStorage<Video[] | null>(STORAGE_KEYS.VIDEOS, null);
    if (!stored) return [];
    return stored.filter(
      (v) => !v.uriString.startsWith('blob:') && !v.uriString.startsWith('demo://'),
    );
  });

  const [playlists, setPlaylists] = useState<Playlist[]>(() => {
    const stored = readStorage<Playlist[] | null>(STORAGE_KEYS.PLAYLISTS, null);
    if (!stored) return [];
    return stored
      .filter(
        (p) =>
          !(p.id === 101 && p.name === 'Weekend Documentaries') &&
          !(p.id === 102 && p.name === 'Late Night Aesthetics'),
      )
      .map((p) => ({
        ...p,
        items: p.items.filter((item) => !item.uri.startsWith('demo://')),
      }));
  });

  const [networkConnections, setNetworkConnections] = useState<NetworkConnection[]>(() => {
    const stored = readStorage<NetworkConnection[] | null>(STORAGE_KEYS.NETWORK, null);
    if (!stored) return [];
    return stored.filter(
      (c) =>
        !(c.id === 201 && c.name === 'Home NAS') &&
        !(c.id === 202 && c.name === 'Studio Archive'),
    );
  });

  const [searchHistory, setSearchHistory] = useState<string[]>(() => {
    const stored = readStorage<string[] | null>(STORAGE_KEYS.SEARCH_HISTORY, null);
    if (!stored) return [];
    if (
      stored.length === 3 &&
      stored[0] === 'Alpine' &&
      stored[1] === 'Tokyo' &&
      stored[2] === 'Studio'
    ) {
      return [];
    }
    return stored;
  });

  const [vaultPin, setVaultPinState] = useState<string | null>(() =>
    readStorage<string | null>(STORAGE_KEYS.VAULT_PIN, null),
  );

  const [vaultBiometricEnabled, setVaultBiometricState] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.VAULT_BIOMETRIC, false),
  );

  const [activeTab, setActiveTab] = useState<TopLevelTab>('MEDIA');
  const [tabStacks, setTabStacks] = useState<Record<TopLevelTab, RouteView[]>>({
    MEDIA: [{ name: 'TOP_LEVEL', tab: 'MEDIA' }],
    PLAYLISTS: [{ name: 'TOP_LEVEL', tab: 'PLAYLISTS' }],
    NETWORK: [{ name: 'TOP_LEVEL', tab: 'NETWORK' }],
    MORE: [{ name: 'TOP_LEVEL', tab: 'MORE' }],
  });

  const [playerSession, setPlayerSession] = useState<PlayerSession | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string) => {
    setToast({ id: Date.now(), text });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => writeStorage(STORAGE_KEYS.APP_PREFS, appPreferences), [appPreferences]);
  useEffect(() => writeStorage(STORAGE_KEYS.PLAYER_PREFS, playerPreferences), [playerPreferences]);
  useEffect(() => {
    const persistable = videos.filter((v) => !v.uriString.startsWith('blob:'));
    writeStorage(STORAGE_KEYS.VIDEOS, persistable);
  }, [videos]);
  useEffect(() => writeStorage(STORAGE_KEYS.PLAYLISTS, playlists), [playlists]);
  useEffect(() => writeStorage(STORAGE_KEYS.NETWORK, networkConnections), [networkConnections]);
  useEffect(() => writeStorage(STORAGE_KEYS.SEARCH_HISTORY, searchHistory), [searchHistory]);
  useEffect(() => writeStorage(STORAGE_KEYS.VAULT_PIN, vaultPin), [vaultPin]);
  useEffect(() => writeStorage(STORAGE_KEYS.VAULT_BIOMETRIC, vaultBiometricEnabled), [vaultBiometricEnabled]);

  useEffect(() => {
    const root = document.documentElement;
    const apply = (isDark: boolean) => {
      root.classList.toggle('dark', isDark);
      root.classList.toggle('pure-black', isDark && appPreferences.useHighContrastDarkTheme);
    };

    if (appPreferences.themeConfig === ThemeConfig.DARK) {
      apply(true);
      return;
    }
    if (appPreferences.themeConfig === ThemeConfig.LIGHT) {
      apply(false);
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    apply(mq.matches);
    const handler = (e: MediaQueryListEvent) => apply(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [appPreferences.themeConfig, appPreferences.useHighContrastDarkTheme]);

  const updateAppPreferences = useCallback((patch: Partial<ApplicationPreferences>) => {
    setAppPreferences((prev) => ({ ...prev, ...patch }));
  }, []);

  const updatePlayerPreferences = useCallback((patch: Partial<PlayerPreferences>) => {
    setPlayerPreferences((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetAllPreferences = useCallback(() => {
    setAppPreferences(DEFAULT_APP_PREFERENCES);
    setPlayerPreferences(DEFAULT_PLAYER_PREFERENCES);
    showToast('Settings reset to defaults');
  }, [showToast]);

  const exportSettingsJson = useCallback(() => {
    return JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        applicationPreferences: appPreferences,
        playerPreferences: playerPreferences,
      },
      null,
      2,
    );
  }, [appPreferences, playerPreferences]);

  const importSettingsJson = useCallback(
    (raw: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') {
          return { ok: false, error: 'Invalid backup file format' };
        }
        if (parsed.applicationPreferences) {
          setAppPreferences({ ...DEFAULT_APP_PREFERENCES, ...parsed.applicationPreferences });
        }
        if (parsed.playerPreferences) {
          setPlayerPreferences({ ...DEFAULT_PLAYER_PREFERENCES, ...parsed.playerPreferences });
        }
        showToast('Settings restored from backup');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not parse JSON backup' };
      }
    },
    [showToast],
  );

  const activeVideos = useMemo(
    () =>
      videos.filter(
        (v) =>
          !v.isHidden &&
          !v.isTrashed &&
          !appPreferences.excludeFolders.some(
            (ex) => v.parentPath === ex || v.parentPath.startsWith(`${ex}/`),
          ),
      ),
    [videos, appPreferences.excludeFolders],
  );

  const hiddenVideos = useMemo(
    () => videos.filter((v) => v.isHidden && !v.isTrashed),
    [videos],
  );

  const trashedVideos = useMemo(
    () => videos.filter((v) => v.isTrashed),
    [videos],
  );

  const recentlyPlayedVideo = useMemo(() => {
    const played = activeVideos.filter((v) => v.lastPlayedAt != null);
    if (played.length === 0) return null;
    return [...played].sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0))[0];
  }, [activeVideos]);

  const importLocalFiles = useCallback(
    (fileList: FileList | File[]): Video[] => {
      const files = Array.from(fileList);
      const nowSec = Math.floor(Date.now() / 1000);
      const created: Video[] = files.map((file, idx) => {
        const objectUrl = URL.createObjectURL(file);
        const ext = getExtension(file.name);
        return {
          id: Date.now() + idx,
          path: `/Storage/Imports/${file.name}`,
          parentPath: '/Storage/Imports',
          duration: 0,
          uriString: objectUrl,
          nameWithExtension: file.name,
          width: 1920,
          height: 1080,
          size: file.size,
          playbackPosition: null,
          dateModified: Math.floor(file.lastModified / 1000) || nowSec,
          dateAdded: nowSec,
          format: ext ? ext.toUpperCase() : 'Video',
          lastPlayedAt: null,
          audioStreams: [
            {
              index: 1,
              title: 'Default Audio',
              codecName: 'AAC',
              language: 'und',
              channelCount: 2,
              sampleRate: 48000,
              bitrate: 192000,
            },
          ],
          subtitleStreams: [],
        };
      });
      if (created.length > 0) {
        setVideos((prev) => [...created, ...prev]);
        showToast(`Added ${created.length} local video${created.length > 1 ? 's' : ''}`);
      }
      return created;
    },
    [showToast],
  );

  const renameVideo = useCallback(
    (videoId: number, newNameWithoutExt: string) => {
      const trimmed = newNameWithoutExt.trim();
      if (!trimmed) return;
      setVideos((prev) =>
        prev.map((v) => {
          if (v.id !== videoId) return v;
          const ext = getExtension(v.nameWithExtension);
          const nameWithExtension = ext ? `${trimmed}.${ext}` : trimmed;
          return {
            ...v,
            nameWithExtension,
            path: `${v.parentPath}/${nameWithExtension}`,
          };
        }),
      );
      showToast('Video renamed');
    },
    [showToast],
  );

  const deleteVideos = useCallback(
    (videoIds: number[], permanently: boolean) => {
      const idSet = new Set(videoIds);
      setVideos((prev) => {
        if (permanently) {
          return prev.filter((v) => !idSet.has(v.id));
        }
        return prev.map((v) =>
          idSet.has(v.id) ? { ...v, isTrashed: true, isHidden: false, trashedAt: Date.now() } : v,
        );
      });
      showToast(
        permanently
          ? `Deleted ${videoIds.length} item${videoIds.length > 1 ? 's' : ''} permanently`
          : `Moved ${videoIds.length} item${videoIds.length > 1 ? 's' : ''} to Trash`,
      );
    },
    [showToast],
  );

  const restoreTrashedVideos = useCallback(
    (videoIds: number[]) => {
      const idSet = new Set(videoIds);
      setVideos((prev) =>
        prev.map((v) => (idSet.has(v.id) ? { ...v, isTrashed: false, trashedAt: null } : v)),
      );
      showToast(`Restored ${videoIds.length} video${videoIds.length > 1 ? 's' : ''}`);
    },
    [showToast],
  );

  const hideVideosToVault = useCallback(
    (videoIds: number[]) => {
      const idSet = new Set(videoIds);
      setVideos((prev) =>
        prev.map((v) =>
          idSet.has(v.id) ? { ...v, isHidden: true, hiddenAt: Date.now() } : v,
        ),
      );
      showToast(`Moved ${videoIds.length} video${videoIds.length > 1 ? 's' : ''} to Vault`);
    },
    [showToast],
  );

  const unhideVideosFromVault = useCallback(
    (videoIds: number[]) => {
      const idSet = new Set(videoIds);
      setVideos((prev) =>
        prev.map((v) => (idSet.has(v.id) ? { ...v, isHidden: false, hiddenAt: null } : v)),
      );
      showToast(`Restored ${videoIds.length} video${videoIds.length > 1 ? 's' : ''} from Vault`);
    },
    [showToast],
  );

  const recordPlaybackProgress = useCallback(
    (videoUri: string, positionMs: number, durationMs: number, completed = false) => {
      if (appPreferences.isHistoryPaused) return;
      setVideos((prev) =>
        prev.map((v) => {
          if (v.uriString !== videoUri) return v;
          const nextDuration = durationMs > 0 ? durationMs : v.duration;
          const nextPos = completed ? -1 : positionMs;
          return {
            ...v,
            duration: nextDuration,
            playbackPosition: nextPos,
            lastPlayedAt: Date.now(),
          };
        }),
      );
    },
    [appPreferences.isHistoryPaused],
  );

  const clearWatchHistory = useCallback(() => {
    setVideos((prev) =>
      prev.map((v) => ({ ...v, lastPlayedAt: null, playbackPosition: null })),
    );
    showToast('Watch history cleared');
  }, [showToast]);

  const createLocalPlaylist = useCallback(
    (name: string, initialVideoUris: string[] = []): Playlist => {
      const items: PlaylistItem[] = initialVideoUris.map((uri, idx) => {
        const match = videos.find((v) => v.uriString === uri);
        return {
          id: Date.now() + idx,
          position: idx,
          uri,
          title: match ? match.nameWithExtension.replace(/\.[^/.]+$/, '') : null,
          tvgLogo: match?.thumbnailUrl ?? null,
          duration: match ? Math.round(match.duration / 1000) : -1,
          groupTitle: null,
          lastPlayedAt: null,
        };
      });
      const created: Playlist = {
        id: Date.now(),
        name: name.trim(),
        type: PlaylistType.LOCAL,
        source: null,
        items,
        lastRefreshedAt: null,
      };
      setPlaylists((prev) => [created, ...prev]);
      showToast(`Created playlist "${created.name}"`);
      return created;
    },
    [videos, showToast],
  );

  const createM3UUrlPlaylist = useCallback(
    async (url: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch(url);
        if (!res.ok) {
          return { ok: false, error: `Server responded with ${res.status}` };
        }
        const text = await res.text();
        const parsed = parseM3U(text);
        if (parsed.length === 0) {
          return { ok: false, error: 'No playlist entries found in M3U URL' };
        }
        const nameGuess =
          url.split('/').pop()?.split('?')[0]?.replace(/\.(m3u8?|txt)$/i, '') || 'M3U Playlist';
        const playlist: Playlist = {
          id: Date.now(),
          name: nameGuess,
          type: PlaylistType.M3U_URL,
          source: url,
          items: toPlaylistItems(parsed),
          lastRefreshedAt: Date.now(),
        };
        setPlaylists((prev) => [playlist, ...prev]);
        showToast(`Imported ${playlist.items.length} entries`);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to fetch M3U URL (check CORS or network reachability)' };
      }
    },
    [showToast],
  );

  const createM3UFilePlaylist = useCallback(
    (name: string, content: string): Playlist => {
      const parsed = parseM3U(content);
      const playlist: Playlist = {
        id: Date.now(),
        name: name.replace(/\.(m3u8?|txt)$/i, '') || 'Imported Playlist',
        type: PlaylistType.M3U_FILE,
        source: name,
        items: toPlaylistItems(parsed),
        lastRefreshedAt: Date.now(),
      };
      setPlaylists((prev) => [playlist, ...prev]);
      showToast(`Imported "${playlist.name}" (${playlist.items.length} items)`);
      return playlist;
    },
    [showToast],
  );

  const renamePlaylist = useCallback(
    (playlistId: number, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      setPlaylists((prev) => prev.map((p) => (p.id === playlistId ? { ...p, name: trimmed } : p)));
      showToast('Playlist renamed');
    },
    [showToast],
  );

  const deletePlaylist = useCallback(
    (playlistId: number) => {
      setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      showToast('Playlist deleted');
    },
    [showToast],
  );

  const addVideosToPlaylist = useCallback(
    (playlistId: number, videoUris: string[]) => {
      setPlaylists((prev) =>
        prev.map((p) => {
          if (p.id !== playlistId) return p;
          const existingUris = new Set(p.items.map((i) => i.uri));
          const toAdd = videoUris.filter((u) => !existingUris.has(u));
          if (toAdd.length === 0) return p;
          const startPos = p.items.length;
          const addedItems: PlaylistItem[] = toAdd.map((uri, idx) => {
            const match = videos.find((v) => v.uriString === uri);
            return {
              id: Date.now() + idx,
              position: startPos + idx,
              uri,
              title: match ? match.nameWithExtension.replace(/\.[^/.]+$/, '') : null,
              tvgLogo: match?.thumbnailUrl ?? null,
              duration: match ? Math.round(match.duration / 1000) : -1,
              groupTitle: null,
              lastPlayedAt: null,
            };
          });
          return { ...p, items: [...p.items, ...addedItems] };
        }),
      );
      showToast('Added to playlist');
    },
    [videos, showToast],
  );

  const removeItemFromPlaylist = useCallback((playlistId: number, itemUri: string) => {
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === playlistId
          ? {
              ...p,
              items: p.items
                .filter((i) => i.uri !== itemUri)
                .map((i, idx) => ({ ...i, position: idx })),
            }
          : p,
      ),
    );
  }, []);

  const reorderPlaylistItems = useCallback((playlistId: number, orderedUris: string[]) => {
    setPlaylists((prev) =>
      prev.map((p) => {
        if (p.id !== playlistId) return p;
        const byUri = new Map(p.items.map((i) => [i.uri, i]));
        const nextItems = orderedUris
          .map((uri, idx) => {
            const item = byUri.get(uri);
            return item ? { ...item, position: idx } : null;
          })
          .filter((x): x is PlaylistItem => x !== null);
        return { ...p, items: nextItems };
      }),
    );
  }, []);

  const refreshPlaylist = useCallback(
    async (playlistId: number) => {
      const target = playlists.find((p) => p.id === playlistId);
      if (!target || target.type !== PlaylistType.M3U_URL || !target.source) {
        setPlaylists((prev) =>
          prev.map((p) => (p.id === playlistId ? { ...p, lastRefreshedAt: Date.now() } : p)),
        );
        return;
      }
      try {
        const res = await fetch(target.source);
        if (res.ok) {
          const text = await res.text();
          const parsed = parseM3U(text);
          if (parsed.length > 0) {
            setPlaylists((prev) =>
              prev.map((p) =>
                p.id === playlistId
                  ? { ...p, items: toPlaylistItems(parsed), lastRefreshedAt: Date.now() }
                  : p,
              ),
            );
            showToast('Playlist refreshed');
            return;
          }
        }
        showToast('Could not refresh remote M3U');
      } catch {
        showToast('Could not reach M3U source');
      }
    },
    [playlists, showToast],
  );

  const markPlaylistItemPlayed = useCallback((playlistId: number, itemId: number) => {
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === playlistId
          ? {
              ...p,
              items: p.items.map((item) =>
                item.id === itemId ? { ...item, lastPlayedAt: Date.now() } : item,
              ),
            }
          : p,
      ),
    );
  }, []);

  const saveNetworkConnection = useCallback(
    (conn: Omit<NetworkConnection, 'id'> & { id?: number }): NetworkConnection => {
      if (conn.id) {
        const updated: NetworkConnection = { ...conn, id: conn.id };
        setNetworkConnections((prev) => prev.map((c) => (c.id === conn.id ? updated : c)));
        showToast(`Saved "${updated.name}"`);
        return updated;
      }
      const created: NetworkConnection = { ...conn, id: Date.now() };
      setNetworkConnections((prev) => [created, ...prev]);
      showToast(`Added "${created.name}"`);
      return created;
    },
    [showToast],
  );

  const deleteNetworkConnection = useCallback(
    (id: number) => {
      setNetworkConnections((prev) => prev.filter((c) => c.id !== id));
      showToast('Connection deleted');
    },
    [showToast],
  );

  const addSearchHistory = useCallback((query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearchHistory((prev) => [trimmed, ...prev.filter((q) => q !== trimmed)].slice(0, 12));
  }, []);

  const removeSearchHistory = useCallback((query: string) => {
    setSearchHistory((prev) => prev.filter((q) => q !== query));
  }, []);

  const clearSearchHistory = useCallback(() => setSearchHistory([]), []);

  const setVaultPin = useCallback((pin: string) => setVaultPinState(pin), []);
  const setVaultBiometricEnabled = useCallback((enabled: boolean) => setVaultBiometricState(enabled), []);

  const switchTab = useCallback((tab: TopLevelTab) => {
    setActiveTab(tab);
  }, []);

  const pushRoute = useCallback(
    (route: RouteView) => {
      setTabStacks((prev) => ({
        ...prev,
        [activeTab]: [...prev[activeTab], route],
      }));
    },
    [activeTab],
  );

  const popRoute = useCallback(() => {
    setTabStacks((prev) => {
      const stack = prev[activeTab];
      if (stack.length > 1) {
        return { ...prev, [activeTab]: stack.slice(0, -1) };
      }
      if (activeTab !== 'MEDIA') {
        setActiveTab('MEDIA');
      }
      return prev;
    });
  }, [activeTab]);

  const openSettingsSection = useCallback(
    (section: SettingsSection) => {
      setTabStacks((prev) => ({
        ...prev,
        [activeTab]: [...prev[activeTab], { name: 'SETTINGS_DETAIL', section }],
      }));
    },
    [activeTab],
  );

  const routeStack = tabStacks[activeTab];
  const currentRoute = routeStack[routeStack.length - 1];

  const openPlayer = useCallback(
    (queue: Video[], startIndex = 0, playlistId?: number, startFromBeginning = false) => {
      if (queue.length === 0) return;
      const safeIndex = Math.max(0, Math.min(startIndex, queue.length - 1));
      setPlayerSession({ queue, currentIndex: safeIndex, playlistId, startFromBeginning });
    },
    [],
  );

  const openExternalUrlInPlayer = useCallback(
    (url: string, title?: string) => {
      const trimmed = url.trim();
      if (!trimmed) return;
      const fileName = title || trimmed.split('/').pop()?.split('?')[0] || 'Network Stream.mp4';
      const streamVideo: Video = {
        id: Date.now(),
        path: trimmed,
        parentPath: 'Network',
        duration: 0,
        uriString: trimmed,
        nameWithExtension: fileName.includes('.') ? fileName : `${fileName}.mp4`,
        width: 1920,
        height: 1080,
        size: 0,
        playbackPosition: null,
        dateModified: Math.floor(Date.now() / 1000),
        dateAdded: Math.floor(Date.now() / 1000),
        format: 'Stream',
        isNetwork: true,
        audioStreams: [
          {
            index: 1,
            title: 'Stream Audio',
            codecName: 'AAC',
            language: 'und',
            channelCount: 2,
            sampleRate: 48000,
            bitrate: 192000,
          },
        ],
        subtitleStreams: [],
      };
      setPlayerSession({ queue: [streamVideo], currentIndex: 0 });
    },
    [],
  );

  const closePlayer = useCallback(() => setPlayerSession(null), []);
  const setPlayerIndex = useCallback((index: number) => {
    setPlayerSession((prev) => (prev ? { ...prev, currentIndex: index } : null));
  }, []);

  const value: AppContextValue = {
    appPreferences,
    playerPreferences,
    updateAppPreferences,
    updatePlayerPreferences,
    resetAllPreferences,
    exportSettingsJson,
    importSettingsJson,
    videos,
    activeVideos,
    hiddenVideos,
    trashedVideos,
    recentlyPlayedVideo,
    importLocalFiles,
    renameVideo,
    deleteVideos,
    restoreTrashedVideos,
    hideVideosToVault,
    unhideVideosFromVault,
    recordPlaybackProgress,
    clearWatchHistory,
    playlists,
    createLocalPlaylist,
    createM3UUrlPlaylist,
    createM3UFilePlaylist,
    renamePlaylist,
    deletePlaylist,
    addVideosToPlaylist,
    removeItemFromPlaylist,
    reorderPlaylistItems,
    refreshPlaylist,
    markPlaylistItemPlayed,
    networkConnections,
    saveNetworkConnection,
    deleteNetworkConnection,
    searchHistory,
    addSearchHistory,
    removeSearchHistory,
    clearSearchHistory,
    vaultPin,
    vaultBiometricEnabled,
    setVaultPin,
    setVaultBiometricEnabled,
    activeTab,
    routeStack,
    currentRoute,
    switchTab,
    pushRoute,
    popRoute,
    openSettingsSection,
    playerSession,
    openPlayer,
    openExternalUrlInPlayer,
    closePlayer,
    setPlayerIndex,
    toast,
    showToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
