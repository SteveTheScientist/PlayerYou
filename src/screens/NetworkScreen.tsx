import React, { useState } from 'react';
import { useApp } from '../store/AppContext';
import { NetworkConnection, NetworkProtocol } from '../types/models';
import { NextDialog } from '../components/ui/NextDialog';
import {
  ChevronRight,
  Edit3,
  Globe,
  HardDrive,
  Link2,
  MoreVertical,
  Play,
  Plus,
  Server,
  Shield,
  Trash2,
} from 'lucide-react';

const PROTOCOL_LABELS: Record<NetworkProtocol, string> = {
  [NetworkProtocol.SMB]: 'SMB',
  [NetworkProtocol.FTP]: 'FTP',
  [NetworkProtocol.SFTP]: 'SFTP',
  [NetworkProtocol.WEBDAV]: 'WebDAV',
};

function getConnectionAddress(conn: NetworkConnection): string {
  const defaultPort =
    conn.protocol === NetworkProtocol.SMB
      ? 445
      : conn.protocol === NetworkProtocol.FTP
        ? 21
        : conn.protocol === NetworkProtocol.SFTP
          ? 22
          : conn.useHttps
            ? 443
            : 80;
  const portPart = conn.port && conn.port !== defaultPort ? `:${conn.port}` : '';
  const pathPart = conn.path ? (conn.path.startsWith('/') ? conn.path : `/${conn.path}`) : '';
  const scheme =
    conn.protocol === NetworkProtocol.WEBDAV
      ? conn.useHttps
        ? 'https://'
        : 'http://'
      : `${conn.protocol.toLowerCase()}://`;
  return `${scheme}${conn.host}${portPart}${pathPart}`;
}

export const NetworkScreen: React.FC = () => {
  const {
    networkConnections,
    deleteNetworkConnection,
    pushRoute,
    openExternalUrlInPlayer,
  } = useApp();

  const [streamDialogOpen, setStreamDialogOpen] = useState(false);
  const [streamUrl, setStreamUrl] = useState('');
  const [streamTitle, setStreamTitle] = useState('');
  const [menuConnId, setMenuConnId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<NetworkConnection | null>(null);

  const handleOpenStream = () => {
    const trimmed = streamUrl.trim();
    if (!trimmed) return;
    openExternalUrlInPlayer(trimmed, streamTitle.trim() || undefined);
    setStreamUrl('');
    setStreamTitle('');
    setStreamDialogOpen(false);
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between px-4 sm:px-6 h-16 bg-[var(--np-surface-container)] shrink-0">
        <h1 className="text-xl font-bold tracking-tight">Network</h1>
        <button
          type="button"
          onClick={() => setStreamDialogOpen(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-sm font-medium bg-[var(--np-secondary-container)] text-[var(--np-on-secondary-container)] hover:opacity-90 transition-opacity"
        >
          <Link2 className="w-4 h-4" />
          <span>Open Stream URL</span>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto rounded-t-3xl bg-[var(--np-bg)] px-3 sm:px-6 py-4 pb-28">
        <div className="max-w-4xl mx-auto space-y-6">
          <section className="rounded-2xl bg-[var(--np-surface-container-low)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--np-primary-container)] text-[var(--np-on-primary-container)] flex items-center justify-center shrink-0">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">Direct Network Stream</h2>
                <p className="text-xs text-[var(--np-on-surface-variant)] mt-0.5">
                  Play HTTP/HTTPS video streams directly or browse saved NAS & WebDAV shares.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStreamDialogOpen(true)}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium bg-[var(--np-primary)] text-[var(--np-on-primary)] hover:opacity-90"
            >
              <Play className="w-4 h-4" />
              <span>Play URL</span>
            </button>
          </section>

          <section>
            <div className="flex items-center justify-between px-1 mb-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--np-primary)]">
                Saved Connections
              </h2>
              <span className="text-xs text-[var(--np-on-surface-variant)] font-mono-tabular">
                {networkConnections.length} server{networkConnections.length === 1 ? '' : 's'}
              </span>
            </div>

            {networkConnections.length === 0 ? (
              <div className="py-16 text-center max-w-sm mx-auto">
                <Server className="w-10 h-10 mx-auto mb-3 text-[var(--np-primary)] opacity-75" />
                <h3 className="text-base font-semibold">No network servers</h3>
                <p className="text-sm text-[var(--np-on-surface-variant)] mt-1">
                  Add an SMB, FTP, SFTP, or WebDAV server to browse and stream remote media.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-0.5">
                {networkConnections.map((conn, idx) => {
                  const isFirst = idx === 0;
                  const isLast = idx === networkConnections.length - 1;
                  const radiusClass = `${isFirst ? 'rounded-t-2xl' : 'rounded-t-md'} ${
                    isLast ? 'rounded-b-2xl' : 'rounded-b-md'
                  }`;

                  return (
                    <div
                      key={conn.id}
                      className={`relative flex items-center justify-between gap-2 px-4 py-3 ${radiusClass} bg-[var(--np-surface-container-low)] hover:bg-[var(--np-surface-container)] transition-colors`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          pushRoute({
                            name: 'NETWORK_BROWSE',
                            connectionId: conn.id,
                            path: '',
                          })
                        }
                        className="flex items-center gap-3.5 flex-1 min-w-0 text-left"
                      >
                        <div className="w-11 h-11 rounded-2xl bg-[var(--np-surface-container-high)] text-[var(--np-primary)] flex items-center justify-center shrink-0">
                          {conn.protocol === NetworkProtocol.SFTP ? (
                            <Shield className="w-5 h-5" />
                          ) : conn.protocol === NetworkProtocol.SMB ? (
                            <HardDrive className="w-5 h-5" />
                          ) : (
                            <Server className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm sm:text-base font-medium truncate">
                              {conn.name}
                            </span>
                            <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--np-primary)] font-mono-tabular">
                              {PROTOCOL_LABELS[conn.protocol]}
                            </span>
                          </div>
                          <div className="text-xs text-[var(--np-on-surface-variant)] truncate mt-0.5 font-mono-tabular">
                            {getConnectionAddress(conn)}
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[var(--np-on-surface-variant)] shrink-0" />
                      </button>

                      <div className="relative shrink-0">
                        <button
                          type="button"
                          onClick={() => setMenuConnId(menuConnId === conn.id ? null : conn.id)}
                          className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center justify-center"
                          aria-label={`Actions for ${conn.name}`}
                        >
                          <MoreVertical className="w-5 h-5" />
                        </button>

                        {menuConnId === conn.id && (
                          <div
                            className="absolute right-0 top-11 z-30 w-44 rounded-2xl bg-[var(--np-surface-container-high)] border border-[var(--np-outline-variant)]/40 shadow-xl py-1.5"
                            onMouseLeave={() => setMenuConnId(null)}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setMenuConnId(null);
                                pushRoute({ name: 'NETWORK_ADD', connectionId: conn.id });
                              }}
                              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-[var(--np-surface-container-highest)] text-left"
                            >
                              <Edit3 className="w-4 h-4" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setMenuConnId(null);
                                setDeleteTarget(conn);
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
          </section>
        </div>
      </div>

      <button
        type="button"
        onClick={() => pushRoute({ name: 'NETWORK_ADD' })}
        aria-label="Add network connection"
        className="fixed right-5 bottom-24 md:bottom-6 z-30 w-14 h-14 rounded-2xl bg-[var(--np-primary-container)] text-[var(--np-on-primary-container)] shadow-lg flex items-center justify-center"
      >
        <Plus className="w-6 h-6" />
      </button>

      <NextDialog
        open={streamDialogOpen}
        onClose={() => setStreamDialogOpen(false)}
        title="Open Stream URL"
        actions={
          <>
            <button
              type="button"
              onClick={() => setStreamDialogOpen(false)}
              className="px-4 py-2 rounded-full text-sm font-medium text-[var(--np-on-surface-variant)]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!streamUrl.trim()}
              onClick={handleOpenStream}
              className="px-5 py-2 rounded-full text-sm font-medium bg-[var(--np-primary)] text-[var(--np-on-primary)] disabled:opacity-40"
            >
              Play
            </button>
          </>
        }
      >
        <div className="space-y-3 pb-1">
          <div>
            <label className="block text-xs font-medium text-[var(--np-on-surface-variant)] mb-1">
              Stream URL
            </label>
            <input
              type="url"
              value={streamUrl}
              onChange={(e) => setStreamUrl(e.target.value)}
              placeholder="https://example.com/video.mp4"
              autoFocus
              className="w-full px-4 py-3 rounded-2xl bg-[var(--np-surface-container)] border border-[var(--np-outline-variant)] text-sm focus:outline-none focus:border-[var(--np-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--np-on-surface-variant)] mb-1">
              Title (Optional)
            </label>
            <input
              type="text"
              value={streamTitle}
              onChange={(e) => setStreamTitle(e.target.value)}
              placeholder="Custom stream title"
              className="w-full px-4 py-3 rounded-2xl bg-[var(--np-surface-container)] border border-[var(--np-outline-variant)] text-sm focus:outline-none focus:border-[var(--np-primary)]"
            />
          </div>
        </div>
      </NextDialog>

      <NextDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Connection?"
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
                if (deleteTarget) deleteNetworkConnection(deleteTarget.id);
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
          Remove "{deleteTarget?.name}" from your saved network servers?
        </p>
      </NextDialog>
    </div>
  );
};
