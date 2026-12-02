import React, { useState } from 'react';
import { useApp } from '../store/AppContext';
import { MediaLayoutMode } from '../types/models';
import { VideoItem } from '../components/media/MediaItems';
import { PinPadPanel } from '../components/vault/PinPadModal';
import { NextDialog } from '../components/ui/NextDialog';
import {
  ArrowLeft,
  Eye,
  Fingerprint,
  Lock,
  Settings,
  ShieldCheck,
  Trash2,
} from 'lucide-react';

export const VaultScreen: React.FC = () => {
  const {
    hiddenVideos,
    appPreferences,
    vaultPin,
    vaultBiometricEnabled,
    setVaultPin,
    setVaultBiometricEnabled,
    unhideVideosFromVault,
    deleteVideos,
    openPlayer,
    popRoute,
    showToast,
  } = useApp();

  const [unlocked, setUnlocked] = useState(false);
  const [setupStage, setSetupStage] = useState<'CREATE' | 'CONFIRM'>('CREATE');
  const [firstPin, setFirstPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const selectionMode = selectedIds.length > 0;

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between px-4 sm:px-6 h-16 bg-[var(--np-surface-container)] shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={popRoute}
            className="w-10 h-10 rounded-full bg-[var(--np-surface-container-high)] flex items-center justify-center"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold">Vault</h1>
        </div>

        {unlocked && (
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-high)] flex items-center justify-center"
            aria-label="Vault security settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        )}
      </header>

      <div className="flex-1 overflow-y-auto rounded-t-3xl bg-[var(--np-bg)] px-3 sm:px-6 py-4 pb-28">
        {!vaultPin ? (
          setupStage === 'CREATE' ? (
            <PinPadPanel
              title="Set Vault PIN"
              subtitle="Choose a 4-digit PIN to protect hidden videos."
              errorText={pinError}
              onComplete={(pin) => {
                setFirstPin(pin);
                setPinError(null);
                setSetupStage('CONFIRM');
              }}
            />
          ) : (
            <PinPadPanel
              title="Confirm Vault PIN"
              subtitle="Re-enter your 4-digit PIN to activate the Vault."
              errorText={pinError}
              onComplete={(pin) => {
                if (pin === firstPin) {
                  setVaultPin(pin);
                  setUnlocked(true);
                  setPinError(null);
                  showToast('Vault PIN configured');
                } else {
                  setPinError('PINs did not match. Try again.');
                  setSetupStage('CREATE');
                  setFirstPin('');
                }
              }}
            />
          )
        ) : !unlocked ? (
          <PinPadPanel
            title="Unlock Vault"
            subtitle="Enter your 4-digit PIN to view hidden media."
            showBiometric={vaultBiometricEnabled}
            onBiometricUnlock={() => {
              setUnlocked(true);
              showToast('Unlocked via biometrics');
            }}
            errorText={pinError}
            onComplete={(pin) => {
              if (pin === vaultPin) {
                setUnlocked(true);
                setPinError(null);
              } else {
                setPinError('Incorrect PIN. Please try again.');
              }
            }}
          />
        ) : hiddenVideos.length === 0 ? (
          <div className="py-20 text-center max-w-sm mx-auto">
            <Lock className="w-10 h-10 mx-auto mb-3 text-[var(--np-primary)] opacity-75" />
            <h2 className="text-lg font-semibold">Vault is empty</h2>
            <p className="text-sm text-[var(--np-on-surface-variant)] mt-1">
              Long-press any video in your Media Library and choose Hide to move it here.
            </p>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto flex flex-col gap-0.5">
            {hiddenVideos.map((video, idx) => (
              <VideoItem
                key={video.id}
                video={video}
                preferences={appPreferences}
                forceLayout={MediaLayoutMode.LIST}
                isRecentlyPlayed={false}
                selected={selectedIds.includes(video.id)}
                selectionMode={selectionMode}
                isFirst={idx === 0}
                isLast={idx === hiddenVideos.length - 1}
                onClick={() => {
                  if (selectionMode) toggleSelect(video.id);
                  else openPlayer(hiddenVideos, idx);
                }}
                onLongPress={() => toggleSelect(video.id)}
              />
            ))}
          </div>
        )}
      </div>

      {unlocked && selectionMode && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-30 bg-[var(--np-surface-container-high)] border border-[var(--np-outline-variant)]/50 rounded-full shadow-2xl px-4 py-1.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              unhideVideosFromVault(selectedIds);
              setSelectedIds([]);
            }}
            className="min-h-[44px] px-3 rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center gap-2 text-sm font-medium"
          >
            <Eye className="w-4 h-4" />
            <span>Unhide ({selectedIds.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              deleteVideos(selectedIds, true);
              setSelectedIds([]);
            }}
            className="min-h-[44px] px-3 rounded-full hover:bg-[var(--np-error-container)]/40 text-[var(--np-error)] flex items-center gap-2 text-sm font-medium"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete</span>
          </button>
        </div>
      )}

      <NextDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Vault Security"
        actions={
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="px-5 py-2 rounded-full text-sm font-medium text-[var(--np-primary)]"
          >
            Done
          </button>
        }
      >
        <div className="space-y-3 pb-2">
          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[var(--np-surface-container)] cursor-pointer">
            <div className="flex items-center gap-3">
              <Fingerprint className="w-5 h-5 text-[var(--np-primary)]" />
              <div>
                <div className="text-sm font-medium">Biometric Unlock</div>
                <div className="text-xs text-[var(--np-on-surface-variant)]">
                  Allow quick biometric pass in Vault prompt
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={vaultBiometricEnabled}
              onChange={(e) => setVaultBiometricEnabled(e.target.checked)}
              className="w-4 h-4 accent-[var(--np-primary)]"
            />
          </label>

          <button
            type="button"
            onClick={() => {
              setUnlocked(false);
              setSettingsOpen(false);
            }}
            className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-[var(--np-surface-container)] hover:bg-[var(--np-surface-container-highest)] text-left"
          >
            <ShieldCheck className="w-5 h-5 text-[var(--np-primary)]" />
            <div>
              <div className="text-sm font-medium">Lock Vault Now</div>
              <div className="text-xs text-[var(--np-on-surface-variant)]">
                Require PIN before viewing hidden files again
              </div>
            </div>
          </button>
        </div>
      </NextDialog>
    </div>
  );
};
