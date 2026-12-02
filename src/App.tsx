import React from 'react';
import { AppProvider, useApp } from './store/AppContext';
import { TopLevelTab } from './types/models';
import { MediaPickerScreen } from './screens/MediaPickerScreen';
import { SearchScreen } from './screens/SearchScreen';
import { VaultScreen } from './screens/VaultScreen';
import { PlaylistListScreen } from './screens/PlaylistListScreen';
import { PlaylistDetailScreen } from './screens/PlaylistDetailScreen';
import { NetworkScreen } from './screens/NetworkScreen';
import { AddConnectionScreen } from './screens/AddConnectionScreen';
import { NetworkBrowseScreen } from './screens/NetworkBrowseScreen';
import { MoreScreen } from './screens/MoreScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { TrashScreen } from './screens/TrashScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SettingsDetailScreen } from './screens/SettingsDetailScreen';
import { VideoPlayerModal } from './components/player/VideoPlayerModal';
import { FolderOpen, Globe, ListVideo, MoreHorizontal, X } from 'lucide-react';

const NAV_ITEMS: Array<{
  tab: TopLevelTab;
  label: string;
  icon: React.ReactNode;
}> = [
  { tab: 'MEDIA', label: 'Media', icon: <FolderOpen className="w-5 h-5" /> },
  { tab: 'PLAYLISTS', label: 'Playlists', icon: <ListVideo className="w-5 h-5" /> },
  { tab: 'NETWORK', label: 'Network', icon: <Globe className="w-5 h-5" /> },
  { tab: 'MORE', label: 'More', icon: <MoreHorizontal className="w-5 h-5" /> },
];

const AppShell: React.FC = () => {
  const { activeTab, currentRoute, switchTab, toast, dismissToast } = useApp();

  const isTopLevel = currentRoute.name === 'TOP_LEVEL';

  const renderScreen = () => {
    switch (currentRoute.name) {
      case 'TOP_LEVEL':
        switch (currentRoute.tab) {
          case 'MEDIA':
            return <MediaPickerScreen />;
          case 'PLAYLISTS':
            return <PlaylistListScreen />;
          case 'NETWORK':
            return <NetworkScreen />;
          case 'MORE':
            return <MoreScreen />;
        }
      case 'SEARCH':
        return <SearchScreen />;
      case 'VAULT':
        return <VaultScreen />;
      case 'HISTORY':
        return <HistoryScreen />;
      case 'TRASH':
        return <TrashScreen />;
      case 'PLAYLIST_DETAIL':
        return <PlaylistDetailScreen playlistId={currentRoute.playlistId} />;
      case 'NETWORK_ADD':
        return <AddConnectionScreen connectionId={currentRoute.connectionId} />;
      case 'NETWORK_BROWSE':
        return (
          <NetworkBrowseScreen
            connectionId={currentRoute.connectionId}
            initialPath={currentRoute.path}
          />
        );
      case 'SETTINGS':
        return <SettingsScreen />;
      case 'SETTINGS_DETAIL':
        return <SettingsDetailScreen mode="DETAIL" section={currentRoute.section} />;
      case 'SETTINGS_FOLDERS':
        return <SettingsDetailScreen mode="FOLDERS" />;
      case 'SETTINGS_LIBRARIES':
        return <SettingsDetailScreen mode="LIBRARIES" />;
    }
  };

  return (
    <div className="h-dvh w-screen overflow-hidden flex flex-col md:flex-row bg-[var(--np-surface-container)] text-[var(--np-on-surface)]">
      {isTopLevel && (
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex flex-col items-center py-5 gap-3 w-20 bg-[var(--np-surface-container)] shrink-0"
        >
          <div className="w-11 h-11 rounded-2xl bg-[var(--np-primary)] text-[var(--np-on-primary)] flex items-center justify-center font-bold text-sm mb-3 shadow-sm">
            NP
          </div>
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.tab;
            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => switchTab(item.tab)}
                className="flex flex-col items-center gap-1 w-full px-2 py-1 group focus-visible:outline-none"
                aria-current={active ? 'page' : undefined}
              >
                <div
                  className={`w-14 h-8 rounded-full flex items-center justify-center transition-colors ${
                    active
                      ? 'bg-[var(--np-secondary-container)] text-[var(--np-on-secondary-container)]'
                      : 'text-[var(--np-on-surface-variant)] group-hover:bg-[var(--np-surface-container-high)]'
                  }`}
                >
                  {item.icon}
                </div>
                <span
                  className={`text-[11px] font-medium ${
                    active ? 'text-[var(--np-on-surface)] font-semibold' : 'text-[var(--np-on-surface-variant)]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      <main className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
        {renderScreen()}
      </main>

      {isTopLevel && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-20 h-16 bg-[var(--np-surface-container)] border-t border-[var(--np-outline-variant)]/30 grid grid-cols-4 items-center px-2"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.tab;
            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => switchTab(item.tab)}
                className="flex flex-col items-center justify-center gap-0.5 h-full"
                aria-current={active ? 'page' : undefined}
              >
                <div
                  className={`w-14 h-7 rounded-full flex items-center justify-center transition-colors ${
                    active
                      ? 'bg-[var(--np-secondary-container)] text-[var(--np-on-secondary-container)]'
                      : 'text-[var(--np-on-surface-variant)]'
                  }`}
                >
                  {item.icon}
                </div>
                <span
                  className={`text-[11px] ${
                    active ? 'text-[var(--np-on-surface)] font-semibold' : 'text-[var(--np-on-surface-variant)] font-medium'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      <VideoPlayerModal />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[60] max-w-sm w-[calc(100%-2rem)] px-4 py-3 rounded-2xl bg-[var(--np-on-surface)] text-[var(--np-surface)] shadow-xl flex items-center justify-between gap-3 text-sm font-medium"
        >
          <span className="truncate">{toast.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            className="shrink-0 opacity-75 hover:opacity-100"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
