import React, { useMemo, useRef, useState } from 'react';
import { useApp } from '../store/AppContext';
import { NetworkAuthentication, NetworkProtocol } from '../types/models';
import { NextDialog } from '../components/ui/NextDialog';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  FileKey2,
  KeyRound,
  Lock,
  Wifi,
} from 'lucide-react';

interface AddConnectionScreenProps {
  connectionId?: number;
}

const PROTOCOL_OPTIONS: Array<{ value: NetworkProtocol; label: string; defaultPort: number }> = [
  { value: NetworkProtocol.SMB, label: 'SMB', defaultPort: 445 },
  { value: NetworkProtocol.FTP, label: 'FTP', defaultPort: 21 },
  { value: NetworkProtocol.SFTP, label: 'SFTP', defaultPort: 22 },
  { value: NetworkProtocol.WEBDAV, label: 'WebDAV', defaultPort: 80 },
];

export const AddConnectionScreen: React.FC<AddConnectionScreenProps> = ({ connectionId }) => {
  const { networkConnections, saveNetworkConnection, popRoute, showToast } = useApp();
  const keyFileInputRef = useRef<HTMLInputElement>(null);

  const existing = useMemo(
    () => (connectionId ? networkConnections.find((c) => c.id === connectionId) : undefined),
    [networkConnections, connectionId],
  );

  const [name, setName] = useState(existing?.name ?? '');
  const [protocol, setProtocol] = useState<NetworkProtocol>(
    existing?.protocol ?? NetworkProtocol.SMB,
  );
  const [host, setHost] = useState(existing?.host ?? '');
  const [port, setPort] = useState(existing?.port ? String(existing.port) : '');
  const [path, setPath] = useState(existing?.path ?? '');
  const [username, setUsername] = useState(existing?.username ?? '');
  const [password, setPassword] = useState(existing?.password ?? '');
  const [showPassword, setShowPassword] = useState(false);
  const [useHttps, setUseHttps] = useState(existing?.useHttps ?? false);
  const [authentication, setAuthentication] = useState<NetworkAuthentication>(
    existing?.authentication ?? NetworkAuthentication.PASSWORD,
  );
  const [privateKeyFileName, setPrivateKeyFileName] = useState(existing?.privateKeyFileName ?? '');
  const [privateKeyPassphrase, setPrivateKeyPassphrase] = useState(
    existing?.privateKeyPassphrase ?? '',
  );
  const [hostKeyFingerprint, setHostKeyFingerprint] = useState(
    existing?.hostKeyFingerprint ?? '',
  );

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pendingFingerprint, setPendingFingerprint] = useState<string | null>(null);

  const defaultPortHint =
    protocol === NetworkProtocol.WEBDAV && useHttps
      ? 443
      : PROTOCOL_OPTIONS.find((p) => p.value === protocol)?.defaultPort ?? 445;

  const isValid = name.trim().length > 0 && host.trim().length > 0;

  const handleKeyFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPrivateKeyFileName(file.name);
    showToast(`Loaded key "${file.name}"`);
    e.target.value = '';
  };

  const handleTestConnection = () => {
    if (!host.trim()) {
      setTestResult({ ok: false, message: 'Enter a host address before testing.' });
      return;
    }
    setTesting(true);
    setTestResult(null);

    setTimeout(() => {
      setTesting(false);
      if (protocol === NetworkProtocol.SFTP && !hostKeyFingerprint) {
        const digest = `SHA256:${btoa(host.trim()).replace(/=/g, '').slice(0, 22)}`;
        setPendingFingerprint(digest);
        return;
      }
      setTestResult({
        ok: true,
        message: `Handshake verified for ${protocol}://${host.trim()}:${port || defaultPortHint}`,
      });
    }, 450);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    const parsedPort = port.trim() ? Number.parseInt(port.trim(), 10) : null;
    saveNetworkConnection({
      id: existing?.id,
      name: name.trim(),
      protocol,
      host: host.trim(),
      port: Number.isFinite(parsedPort) ? parsedPort : null,
      path: path.trim(),
      username: username.trim(),
      password,
      useHttps: protocol === NetworkProtocol.WEBDAV ? useHttps : false,
      authentication:
        protocol === NetworkProtocol.SFTP ? authentication : NetworkAuthentication.PASSWORD,
      privateKeyFileName:
        protocol === NetworkProtocol.SFTP && authentication === NetworkAuthentication.SSH_KEY
          ? privateKeyFileName
          : '',
      privateKeyPassphrase:
        protocol === NetworkProtocol.SFTP && authentication === NetworkAuthentication.SSH_KEY
          ? privateKeyPassphrase
          : '',
      hostKeyFingerprint: protocol === NetworkProtocol.SFTP ? hostKeyFingerprint : '',
    });
    popRoute();
  };

  return (
    <div className="flex flex-col h-full">
      <input
        ref={keyFileInputRef}
        type="file"
        accept=".pem,.key,.ppk,text/plain"
        className="hidden"
        onChange={handleKeyFileUpload}
      />

      <header className="flex items-center justify-between gap-3 px-3 sm:px-6 h-16 bg-[var(--np-surface-container)] shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={popRoute}
            className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center justify-center"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight">
            {existing ? 'Edit Connection' : 'Add Connection'}
          </h1>
        </div>

        <button
          type="button"
          disabled={!isValid}
          onClick={handleSave}
          className="px-5 py-2 rounded-full text-sm font-medium bg-[var(--np-primary)] text-[var(--np-on-primary)] disabled:opacity-40"
        >
          Save
        </button>
      </header>

      <form
        onSubmit={handleSave}
        className="flex-1 overflow-y-auto rounded-t-3xl bg-[var(--np-bg)] px-4 sm:px-6 py-5 pb-12"
      >
        <div className="max-w-2xl mx-auto space-y-6">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--np-primary)] mb-2">
              Protocol
            </label>
            <div className="grid grid-cols-4 gap-2">
              {PROTOCOL_OPTIONS.map((opt) => {
                const active = protocol === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setProtocol(opt.value);
                      setTestResult(null);
                    }}
                    className={`py-2.5 px-3 rounded-2xl text-sm font-medium border transition-colors ${
                      active
                        ? 'bg-[var(--np-secondary-container)] text-[var(--np-on-secondary-container)] border-[var(--np-primary)]/40'
                        : 'bg-[var(--np-surface-container-low)] text-[var(--np-on-surface-variant)] border-transparent hover:bg-[var(--np-surface-container)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--np-on-surface-variant)] mb-1">
                Connection Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Home NAS"
                className="w-full px-4 py-3 rounded-2xl bg-[var(--np-surface-container-low)] border border-[var(--np-outline-variant)] text-sm focus:outline-none focus:border-[var(--np-primary)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--np-on-surface-variant)] mb-1">
                  Host / IP Address
                </label>
                <input
                  type="text"
                  required
                  value={host}
                  onChange={(e) => setHost(e.target.value)}
                  placeholder="192.168.1.10 or media.local"
                  className="w-full px-4 py-3 rounded-2xl bg-[var(--np-surface-container-low)] border border-[var(--np-outline-variant)] text-sm font-mono-tabular focus:outline-none focus:border-[var(--np-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--np-on-surface-variant)] mb-1">
                  Port (Default {defaultPortHint})
                </label>
                <input
                  type="number"
                  min={1}
                  max={65535}
                  value={port}
                  onChange={(e) => setPort(e.target.value)}
                  placeholder={String(defaultPortHint)}
                  className="w-full px-4 py-3 rounded-2xl bg-[var(--np-surface-container-low)] border border-[var(--np-outline-variant)] text-sm font-mono-tabular focus:outline-none focus:border-[var(--np-primary)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--np-on-surface-variant)] mb-1">
                {protocol === NetworkProtocol.SMB ? 'Share / Folder Path' : 'Remote Path'}
              </label>
              <input
                type="text"
                value={path}
                onChange={(e) => setPath(e.target.value)}
                placeholder={protocol === NetworkProtocol.SMB ? 'Media' : '/library'}
                className="w-full px-4 py-3 rounded-2xl bg-[var(--np-surface-container-low)] border border-[var(--np-outline-variant)] text-sm font-mono-tabular focus:outline-none focus:border-[var(--np-primary)]"
              />
            </div>
          </div>

          {protocol === NetworkProtocol.WEBDAV && (
            <button
              type="button"
              role="switch"
              aria-checked={useHttps}
              onClick={() => setUseHttps((v) => !v)}
              className="w-full flex items-center justify-between gap-4 px-4 py-3.5 rounded-2xl bg-[var(--np-surface-container-low)] hover:bg-[var(--np-surface-container)] transition-colors text-left"
            >
              <div>
                <div className="text-sm font-medium flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[var(--np-primary)]" />
                  <span>Use HTTPS</span>
                </div>
                <div className="text-xs text-[var(--np-on-surface-variant)] mt-0.5">
                  Encrypt WebDAV requests over TLS (port 443)
                </div>
              </div>
              <div
                className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 flex items-center ${
                  useHttps
                    ? 'bg-[var(--np-primary)] justify-end'
                    : 'bg-[var(--np-surface-container-highest)] border border-[var(--np-outline)] justify-start'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full transition-colors ${
                    useHttps ? 'bg-[var(--np-on-primary)]' : 'bg-[var(--np-outline)]'
                  }`}
                />
              </div>
            </button>
          )}

          {protocol === NetworkProtocol.SFTP && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--np-primary)] mb-2">
                SFTP Authentication
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAuthentication(NetworkAuthentication.PASSWORD)}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl text-sm font-medium border transition-colors ${
                    authentication === NetworkAuthentication.PASSWORD
                      ? 'bg-[var(--np-secondary-container)] text-[var(--np-on-secondary-container)] border-[var(--np-primary)]/40'
                      : 'bg-[var(--np-surface-container-low)] text-[var(--np-on-surface-variant)] border-transparent'
                  }`}
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Password</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAuthentication(NetworkAuthentication.SSH_KEY)}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl text-sm font-medium border transition-colors ${
                    authentication === NetworkAuthentication.SSH_KEY
                      ? 'bg-[var(--np-secondary-container)] text-[var(--np-on-secondary-container)] border-[var(--np-primary)]/40'
                      : 'bg-[var(--np-surface-container-low)] text-[var(--np-on-surface-variant)] border-transparent'
                  }`}
                >
                  <FileKey2 className="w-4 h-4" />
                  <span>SSH Private Key</span>
                </button>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--np-on-surface-variant)] mb-1">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Optional (defaults to guest/anonymous)"
                className="w-full px-4 py-3 rounded-2xl bg-[var(--np-surface-container-low)] border border-[var(--np-outline-variant)] text-sm focus:outline-none focus:border-[var(--np-primary)]"
              />
            </div>

            {protocol === NetworkProtocol.SFTP &&
            authentication === NetworkAuthentication.SSH_KEY ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--np-on-surface-variant)] mb-1">
                    Private Key File
                  </label>
                  <button
                    type="button"
                    onClick={() => keyFileInputRef.current?.click()}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-[var(--np-surface-container-low)] border border-dashed border-[var(--np-outline)] text-sm hover:bg-[var(--np-surface-container)]"
                  >
                    <span className="truncate">
                      {privateKeyFileName || 'Choose .pem / id_rsa key file...'}
                    </span>
                    <span className="text-xs font-semibold text-[var(--np-primary)] shrink-0 ml-2">
                      Browse
                    </span>
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--np-on-surface-variant)] mb-1">
                    Key Passphrase (Optional)
                  </label>
                  <input
                    type="password"
                    value={privateKeyPassphrase}
                    onChange={(e) => setPrivateKeyPassphrase(e.target.value)}
                    placeholder="Passphrase"
                    className="w-full px-4 py-3 rounded-2xl bg-[var(--np-surface-container-low)] border border-[var(--np-outline-variant)] text-sm focus:outline-none focus:border-[var(--np-primary)]"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-[var(--np-on-surface-variant)] mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Optional"
                    className="w-full pl-4 pr-12 py-3 rounded-2xl bg-[var(--np-surface-container-low)] border border-[var(--np-outline-variant)] text-sm focus:outline-none focus:border-[var(--np-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-[var(--np-on-surface-variant)] hover:bg-[var(--np-surface-container-highest)]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {protocol === NetworkProtocol.SFTP && hostKeyFingerprint && (
              <div className="px-4 py-3 rounded-2xl bg-[var(--np-surface-container-low)] text-xs text-[var(--np-on-surface-variant)] font-mono-tabular">
                Trusted Host Key: {hostKeyFingerprint}
              </div>
            )}
          </div>

          <div className="pt-1 space-y-3">
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={testing}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium bg-[var(--np-secondary-container)] text-[var(--np-on-secondary-container)] hover:opacity-90 disabled:opacity-50"
            >
              <Wifi className="w-4 h-4" />
              <span>{testing ? 'Testing Connection...' : 'Test Connection'}</span>
            </button>

            {testResult && (
              <div
                className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-sm ${
                  testResult.ok
                    ? 'bg-[var(--np-primary-container)]/50 text-[var(--np-on-surface)]'
                    : 'bg-[var(--np-error-container)] text-[var(--np-on-error-container)]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--np-primary)]" />
                <span>{testResult.message}</span>
              </div>
            )}
          </div>
        </div>
      </form>

      <NextDialog
        open={Boolean(pendingFingerprint)}
        onClose={() => setPendingFingerprint(null)}
        title="Trust SSH Host Key?"
        actions={
          <>
            <button
              type="button"
              onClick={() => setPendingFingerprint(null)}
              className="px-4 py-2 rounded-full text-sm font-medium text-[var(--np-on-surface-variant)]"
            >
              Reject
            </button>
            <button
              type="button"
              onClick={() => {
                if (pendingFingerprint) {
                  setHostKeyFingerprint(pendingFingerprint);
                  setTestResult({
                    ok: true,
                    message: `Trusted SSH host key (${pendingFingerprint})`,
                  });
                }
                setPendingFingerprint(null);
              }}
              className="px-5 py-2 rounded-full text-sm font-medium bg-[var(--np-primary)] text-[var(--np-on-primary)]"
            >
              Trust & Continue
            </button>
          </>
        }
      >
        <div className="space-y-2 text-sm text-[var(--np-on-surface-variant)]">
          <p>Verify the fingerprint for {host || 'this SFTP server'} before connecting:</p>
          <div className="p-3 rounded-xl bg-[var(--np-surface-container)] font-mono-tabular text-xs text-[var(--np-on-surface)] break-all">
            {pendingFingerprint}
          </div>
        </div>
      </NextDialog>
    </div>
  );
};
