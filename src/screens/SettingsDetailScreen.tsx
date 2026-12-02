import React, { useMemo, useRef, useState } from 'react';
import { useApp } from '../store/AppContext';
import {
  ControlButtonsPosition,
  DoubleTapGesture,
  LoopMode,
  MediaLayoutMode,
  MediaViewMode,
  Resume,
  ScreenOrientation,
  SettingsSection,
  SubtitleFont,
  ThemeConfig,
  ThumbnailGenerationStrategy,
  VideoContentScale,
} from '../types/models';
import { NextDialog } from '../components/ui/NextDialog';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Download,
  FolderX,
  RotateCcw,
  Upload,
} from 'lucide-react';

interface SettingsDetailScreenProps {
  mode: 'DETAIL' | 'FOLDERS' | 'LIBRARIES';
  section?: SettingsSection;
}

const SECTION_TITLES: Record<SettingsSection, string> = {
  APPEARANCE: 'Appearance',
  MEDIA_LIBRARY: 'Media Library',
  PLAYER: 'Player',
  GESTURES: 'Gestures',
  AUDIO: 'Audio',
  SUBTITLE: 'Subtitle',
  GENERAL: 'General',
  ABOUT: 'About',
};

const LANGUAGE_OPTIONS = [
  { value: '', label: 'System Default' },
  { value: 'en', label: 'English (en)' },
  { value: 'es', label: 'Spanish (es)' },
  { value: 'ja', label: 'Japanese (ja)' },
  { value: 'fr', label: 'French (fr)' },
  { value: 'de', label: 'German (de)' },
  { value: 'ko', label: 'Korean (ko)' },
  { value: 'zh', label: 'Chinese (zh)' },
];

const OPEN_SOURCE_LIBS = [
  { name: 'React', version: '19.1.0', license: 'MIT License', desc: 'Declarative component UI library' },
  { name: 'TypeScript', version: '5.8.3', license: 'Apache-2.0', desc: 'Typed JavaScript language' },
  { name: 'Tailwind CSS', version: '4.1.7', license: 'MIT License', desc: 'Utility-first styling engine' },
  { name: 'Lucide React', version: '0.511.0', license: 'ISC License', desc: 'Crisp icon primitives' },
  { name: 'Vite', version: '6.3.5', license: 'MIT License', desc: 'Frontend build & module bundler' },
  { name: 'Next Player Core', version: '0.21.0', license: 'GNU GPLv3', desc: 'Original open-source Android video player architecture' },
];

const SwitchRow: React.FC<{
  title: string;
  subtitle?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  isFirst?: boolean;
  isLast?: boolean;
}> = ({ title, subtitle, checked, onChange, disabled = false, isFirst = false, isLast = false }) => {
  const radius = `${isFirst ? 'rounded-t-2xl' : 'rounded-t-md'} ${isLast ? 'rounded-b-2xl' : 'rounded-b-md'}`;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      role="switch"
      aria-checked={checked}
      className={`w-full flex items-center justify-between gap-4 px-4 py-3.5 ${radius} bg-[var(--np-surface-container-low)] hover:bg-[var(--np-surface-container)] transition-colors text-left disabled:opacity-45`}
    >
      <div className="min-w-0 flex-1">
        <div className="text-sm sm:text-base font-medium">{title}</div>
        {subtitle && (
          <div className="text-xs text-[var(--np-on-surface-variant)] mt-0.5">{subtitle}</div>
        )}
      </div>
      <div
        className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 flex items-center ${
          checked
            ? 'bg-[var(--np-primary)] justify-end'
            : 'bg-[var(--np-surface-container-highest)] border border-[var(--np-outline)] justify-start'
        }`}
      >
        <div
          className={`w-5 h-5 rounded-full transition-colors ${
            checked ? 'bg-[var(--np-on-primary)]' : 'bg-[var(--np-outline)]'
          }`}
        />
      </div>
    </button>
  );
};

const ActionRow: React.FC<{
  title: string;
  subtitle?: string;
  valueText?: string;
  onClick: () => void;
  icon?: React.ReactNode;
  danger?: boolean;
  isFirst?: boolean;
  isLast?: boolean;
}> = ({ title, subtitle, valueText, onClick, icon, danger = false, isFirst = false, isLast = false }) => {
  const radius = `${isFirst ? 'rounded-t-2xl' : 'rounded-t-md'} ${isLast ? 'rounded-b-2xl' : 'rounded-b-md'}`;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center justify-between gap-4 px-4 py-3.5 ${radius} bg-[var(--np-surface-container-low)] hover:bg-[var(--np-surface-container)] transition-colors text-left`}
    >
      <div className="flex items-center gap-3.5 min-w-0 flex-1">
        {icon && <div className="shrink-0 text-[var(--np-on-surface-variant)]">{icon}</div>}
        <div className="min-w-0 flex-1">
          <div className={`text-sm sm:text-base font-medium ${danger ? 'text-[var(--np-error)]' : ''}`}>
            {title}
          </div>
          {subtitle && (
            <div className="text-xs text-[var(--np-on-surface-variant)] mt-0.5">{subtitle}</div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0 text-xs sm:text-sm text-[var(--np-primary)] font-medium">
        {valueText && <span className="font-mono-tabular">{valueText}</span>}
        <ChevronRight className="w-4 h-4 text-[var(--np-on-surface-variant)]" />
      </div>
    </button>
  );
};

const SliderRow: React.FC<{
  title: string;
  valueLabel: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
  isFirst?: boolean;
  isLast?: boolean;
}> = ({ title, valueLabel, min, max, step, value, onChange, isFirst = false, isLast = false }) => {
  const radius = `${isFirst ? 'rounded-t-2xl' : 'rounded-t-md'} ${isLast ? 'rounded-b-2xl' : 'rounded-b-md'}`;
  return (
    <div className={`px-4 py-3.5 ${radius} bg-[var(--np-surface-container-low)]`}>
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className="text-sm sm:text-base font-medium">{title}</span>
        <span className="text-xs font-semibold text-[var(--np-primary)] font-mono-tabular">
          {valueLabel}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-[var(--np-primary)] cursor-pointer"
      />
    </div>
  );
};

export const SettingsDetailScreen: React.FC<SettingsDetailScreenProps> = ({ mode, section }) => {
  const {
    appPreferences,
    playerPreferences,
    updateAppPreferences,
    updatePlayerPreferences,
    resetAllPreferences,
    exportSettingsJson,
    importSettingsJson,
    videos,
    pushRoute,
    popRoute,
    showToast,
  } = useApp();

  const importInputRef = useRef<HTMLInputElement>(null);

  const [choiceModal, setChoiceModal] = useState<{
    title: string;
    options: Array<{ value: string; label: string }>;
    current: string;
    onSelect: (val: string) => void;
  } | null>(null);

  const [confirmReset, setConfirmReset] = useState(false);

  const allKnownFolders = useMemo(() => {
    const set = new Set<string>(appPreferences.excludeFolders);
    for (const v of videos) {
      if (v.parentPath) set.add(v.parentPath);
    }
    return Array.from(set).sort();
  }, [videos, appPreferences.excludeFolders]);

  const title =
    mode === 'FOLDERS'
      ? 'Excluded Folders'
      : mode === 'LIBRARIES'
        ? 'Open Source Libraries'
        : section
          ? SECTION_TITLES[section]
          : 'Settings';

  const handleExport = () => {
    const json = exportSettingsJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'next-player-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup exported as next-player-backup.json');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importSettingsJson(text);
    if (!res.ok) {
      showToast(res.error || 'Import failed');
    }
    e.target.value = '';
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center gap-3 px-4 sm:px-6 h-16 bg-[var(--np-surface-container)] shrink-0">
        <button
          type="button"
          onClick={popRoute}
          className="w-10 h-10 rounded-full bg-[var(--np-surface-container-high)] flex items-center justify-center"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold tracking-tight truncate">{title}</h1>
      </header>

      <div className="flex-1 overflow-y-auto rounded-t-3xl bg-[var(--np-bg)] px-3 sm:px-6 py-4 pb-24">
        <div className="max-w-3xl mx-auto space-y-6">
          {mode === 'FOLDERS' && (
            <div className="space-y-3">
              <p className="text-xs text-[var(--np-on-surface-variant)] px-1">
                Checked folders are hidden from the Media library, Folder view, and Search results.
              </p>
              {allKnownFolders.length === 0 ? (
                <div className="py-16 text-center text-sm text-[var(--np-on-surface-variant)]">
                  No folders discovered yet.
                </div>
              ) : (
                <div className="flex flex-col gap-0.5">
                  {allKnownFolders.map((folderPath, idx) => {
                    const excluded = appPreferences.excludeFolders.includes(folderPath);
                    const isFirst = idx === 0;
                    const isLast = idx === allKnownFolders.length - 1;
                    const radius = `${isFirst ? 'rounded-t-2xl' : 'rounded-t-md'} ${
                      isLast ? 'rounded-b-2xl' : 'rounded-b-md'
                    }`;
                    return (
                      <button
                        key={folderPath}
                        type="button"
                        onClick={() => {
                          const next = excluded
                            ? appPreferences.excludeFolders.filter((p) => p !== folderPath)
                            : [...appPreferences.excludeFolders, folderPath];
                          updateAppPreferences({ excludeFolders: next });
                        }}
                        className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 ${radius} bg-[var(--np-surface-container-low)] hover:bg-[var(--np-surface-container)] text-left`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium truncate">
                            {folderPath.split('/').pop() || folderPath}
                          </div>
                          <div className="text-xs text-[var(--np-on-surface-variant)] font-mono-tabular truncate">
                            {folderPath}
                          </div>
                        </div>
                        <div
                          className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 ${
                            excluded
                              ? 'bg-[var(--np-primary)] border-[var(--np-primary)] text-[var(--np-on-primary)]'
                              : 'border-[var(--np-outline)]'
                          }`}
                        >
                          {excluded && <Check className="w-4 h-4" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {mode === 'LIBRARIES' && (
            <div className="flex flex-col gap-0.5">
              {OPEN_SOURCE_LIBS.map((lib, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === OPEN_SOURCE_LIBS.length - 1;
                const radius = `${isFirst ? 'rounded-t-2xl' : 'rounded-t-md'} ${
                  isLast ? 'rounded-b-2xl' : 'rounded-b-md'
                }`;
                return (
                  <div
                    key={lib.name}
                    className={`px-4 py-3.5 ${radius} bg-[var(--np-surface-container-low)]`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-base font-medium">{lib.name}</span>
                      <span className="text-xs font-mono-tabular text-[var(--np-primary)]">
                        v{lib.version} · {lib.license}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--np-on-surface-variant)] mt-1">{lib.desc}</p>
                  </div>
                );
              })}
            </div>
          )}

          {mode === 'DETAIL' && section === 'APPEARANCE' && (
            <>
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--np-primary)] px-2 mb-2">
                  Theme
                </h2>
                <div className="flex flex-col gap-0.5">
                  <ActionRow
                    isFirst
                    title="Dark Theme"
                    subtitle="Choose light, dark, or match OS setting"
                    valueText={appPreferences.themeConfig}
                    onClick={() =>
                      setChoiceModal({
                        title: 'Dark Theme',
                        current: appPreferences.themeConfig,
                        options: [
                          { value: ThemeConfig.SYSTEM, label: 'Follow System' },
                          { value: ThemeConfig.LIGHT, label: 'Light' },
                          { value: ThemeConfig.DARK, label: 'Dark' },
                        ],
                        onSelect: (val) => updateAppPreferences({ themeConfig: val as ThemeConfig }),
                      })
                    }
                  />
                  <SwitchRow
                    title="Pure Black Dark Mode"
                    subtitle="True #000000 OLED surface when dark theme is active"
                    checked={appPreferences.useHighContrastDarkTheme}
                    onChange={(v) => updateAppPreferences({ useHighContrastDarkTheme: v })}
                  />
                  <SwitchRow
                    isLast
                    title="Dynamic Material Colors"
                    subtitle="Adaptive teal & slate tonal surface elevation"
                    checked={appPreferences.useDynamicColors}
                    onChange={(v) => updateAppPreferences({ useDynamicColors: v })}
                  />
                </div>
              </div>

              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--np-primary)] px-2 mb-2">
                  Library Indicators
                </h2>
                <div className="flex flex-col gap-0.5">
                  <SwitchRow
                    isFirst
                    title="Mark Last Played Media"
                    subtitle="Highlight your most recently played video title"
                    checked={appPreferences.markLastPlayedMedia}
                    onChange={(v) => updateAppPreferences({ markLastPlayedMedia: v })}
                  />
                  <SwitchRow
                    isLast
                    title="Show Played Progress"
                    subtitle="Display watch progress bar on thumbnails and cards"
                    checked={appPreferences.showPlayedProgress}
                    onChange={(v) => updateAppPreferences({ showPlayedProgress: v })}
                  />
                </div>
              </div>
            </>
          )}

          {mode === 'DETAIL' && section === 'MEDIA_LIBRARY' && (
            <>
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--np-primary)] px-2 mb-2">
                  Browsing & Layout
                </h2>
                <div className="flex flex-col gap-0.5">
                  <ActionRow
                    isFirst
                    title="Default View Mode"
                    valueText={appPreferences.mediaViewMode}
                    onClick={() =>
                      setChoiceModal({
                        title: 'View Mode',
                        current: appPreferences.mediaViewMode,
                        options: [
                          { value: MediaViewMode.FOLDERS, label: 'Folders' },
                          { value: MediaViewMode.TREE, label: 'Folder Tree' },
                          { value: MediaViewMode.FILES, label: 'All Files' },
                        ],
                        onSelect: (val) => updateAppPreferences({ mediaViewMode: val as MediaViewMode }),
                      })
                    }
                  />
                  <ActionRow
                    title="Layout Style"
                    valueText={appPreferences.mediaLayoutMode}
                    onClick={() =>
                      setChoiceModal({
                        title: 'Layout Style',
                        current: appPreferences.mediaLayoutMode,
                        options: [
                          { value: MediaLayoutMode.LIST, label: 'List' },
                          { value: MediaLayoutMode.GRID, label: 'Grid' },
                        ],
                        onSelect: (val) =>
                          updateAppPreferences({ mediaLayoutMode: val as MediaLayoutMode }),
                      })
                    }
                  />
                  <ActionRow
                    isLast
                    title="Excluded Folders"
                    subtitle="Hide folders from your library"
                    valueText={`${appPreferences.excludeFolders.length}`}
                    icon={<FolderX className="w-5 h-5" />}
                    onClick={() => pushRoute({ name: 'SETTINGS_FOLDERS' })}
                  />
                </div>
              </div>

              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--np-primary)] px-2 mb-2">
                  Visible Fields
                </h2>
                <div className="flex flex-col gap-0.5">
                  <SwitchRow
                    isFirst
                    title="Thumbnails"
                    checked={appPreferences.showThumbnailField}
                    onChange={(v) => updateAppPreferences({ showThumbnailField: v })}
                  />
                  <SwitchRow
                    title="Duration"
                    checked={appPreferences.showDurationField}
                    onChange={(v) => updateAppPreferences({ showDurationField: v })}
                  />
                  <SwitchRow
                    title="Folder Total Duration"
                    checked={appPreferences.showFolderDurationField}
                    onChange={(v) => updateAppPreferences({ showFolderDurationField: v })}
                  />
                  <SwitchRow
                    title="File Extension"
                    checked={appPreferences.showExtensionField}
                    onChange={(v) => updateAppPreferences({ showExtensionField: v })}
                  />
                  <SwitchRow
                    title="File Path"
                    checked={appPreferences.showPathField}
                    onChange={(v) => updateAppPreferences({ showPathField: v })}
                  />
                  <SwitchRow
                    title="Resolution"
                    checked={appPreferences.showResolutionField}
                    onChange={(v) => updateAppPreferences({ showResolutionField: v })}
                  />
                  <SwitchRow
                    isLast
                    title="File Size"
                    checked={appPreferences.showSizeField}
                    onChange={(v) => updateAppPreferences({ showSizeField: v })}
                  />
                </div>
              </div>

              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--np-primary)] px-2 mb-2">
                  Thumbnails & Badges
                </h2>
                <div className="flex flex-col gap-0.5">
                  <ActionRow
                    isFirst
                    title="Thumbnail Strategy"
                    valueText={appPreferences.thumbnailGenerationStrategy.replace(/_/g, ' ')}
                    onClick={() =>
                      setChoiceModal({
                        title: 'Thumbnail Strategy',
                        current: appPreferences.thumbnailGenerationStrategy,
                        options: [
                          { value: ThumbnailGenerationStrategy.FIRST_FRAME, label: 'First Frame' },
                          {
                            value: ThumbnailGenerationStrategy.FRAME_AT_PERCENTAGE,
                            label: 'Frame at Percentage',
                          },
                          { value: ThumbnailGenerationStrategy.HYBRID, label: 'Hybrid' },
                        ],
                        onSelect: (val) =>
                          updateAppPreferences({
                            thumbnailGenerationStrategy: val as ThumbnailGenerationStrategy,
                          }),
                      })
                    }
                  />
                  {appPreferences.thumbnailGenerationStrategy ===
                    ThumbnailGenerationStrategy.FRAME_AT_PERCENTAGE && (
                    <SliderRow
                      title="Thumbnail Frame Position"
                      valueLabel={`${Math.round(appPreferences.thumbnailFramePosition * 100)}%`}
                      min={0.05}
                      max={0.95}
                      step={0.05}
                      value={appPreferences.thumbnailFramePosition}
                      onChange={(v) => updateAppPreferences({ thumbnailFramePosition: v })}
                    />
                  )}
                  <SliderRow
                    isLast
                    title="New Video Badge Threshold"
                    valueLabel={`${appPreferences.newVideoThresholdDays} days`}
                    min={0}
                    max={30}
                    step={1}
                    value={appPreferences.newVideoThresholdDays}
                    onChange={(v) => updateAppPreferences({ newVideoThresholdDays: v })}
                  />
                </div>
              </div>
            </>
          )}

          {mode === 'DETAIL' && section === 'PLAYER' && (
            <>
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--np-primary)] px-2 mb-2">
                  Playback Behavior
                </h2>
                <div className="flex flex-col gap-0.5">
                  <ActionRow
                    isFirst
                    title="Resume Playback"
                    valueText={playerPreferences.resume}
                    onClick={() =>
                      setChoiceModal({
                        title: 'Resume Playback',
                        current: playerPreferences.resume,
                        options: [
                          { value: Resume.YES, label: 'Always Resume' },
                          { value: Resume.NO, label: 'Start From Beginning' },
                          { value: Resume.ASK, label: 'Ask Before Resuming' },
                        ],
                        onSelect: (val) => updatePlayerPreferences({ resume: val as Resume }),
                      })
                    }
                  />
                  <SliderRow
                    title="Default Playback Speed"
                    valueLabel={`${playerPreferences.defaultPlaybackSpeed.toFixed(2)}×`}
                    min={0.25}
                    max={4.0}
                    step={0.25}
                    value={playerPreferences.defaultPlaybackSpeed}
                    onChange={(v) => updatePlayerPreferences({ defaultPlaybackSpeed: v })}
                  />
                  <ActionRow
                    title="Default Loop Mode"
                    valueText={playerPreferences.loopMode}
                    onClick={() =>
                      setChoiceModal({
                        title: 'Loop Mode',
                        current: playerPreferences.loopMode,
                        options: [
                          { value: LoopMode.OFF, label: 'Off' },
                          { value: LoopMode.ONE, label: 'Repeat Current Video' },
                          { value: LoopMode.ALL, label: 'Repeat Queue' },
                        ],
                        onSelect: (val) => updatePlayerPreferences({ loopMode: val as LoopMode }),
                      })
                    }
                  />
                  <ActionRow
                    title="Video Scale"
                    valueText={playerPreferences.playerVideoZoom.replace(/_/g, ' ')}
                    onClick={() =>
                      setChoiceModal({
                        title: 'Default Video Scale',
                        current: playerPreferences.playerVideoZoom,
                        options: [
                          { value: VideoContentScale.BEST_FIT, label: 'Best Fit' },
                          { value: VideoContentScale.CROP, label: 'Crop' },
                          { value: VideoContentScale.STRETCH, label: 'Stretch' },
                          { value: VideoContentScale.HUNDRED_PERCENT, label: '100%' },
                        ],
                        onSelect: (val) =>
                          updatePlayerPreferences({ playerVideoZoom: val as VideoContentScale }),
                      })
                    }
                  />
                  <ActionRow
                    title="Screen Orientation"
                    valueText={playerPreferences.playerScreenOrientation.replace(/_/g, ' ')}
                    onClick={() =>
                      setChoiceModal({
                        title: 'Screen Orientation',
                        current: playerPreferences.playerScreenOrientation,
                        options: [
                          { value: ScreenOrientation.VIDEO_ORIENTATION, label: 'Match Video' },
                          { value: ScreenOrientation.AUTOMATIC, label: 'Automatic' },
                          { value: ScreenOrientation.LANDSCAPE, label: 'Landscape' },
                          { value: ScreenOrientation.PORTRAIT, label: 'Portrait' },
                        ],
                        onSelect: (val) =>
                          updatePlayerPreferences({
                            playerScreenOrientation: val as ScreenOrientation,
                          }),
                      })
                    }
                  />
                  <SwitchRow
                    title="Autoplay Next Video"
                    checked={playerPreferences.autoplay}
                    onChange={(v) => updatePlayerPreferences({ autoplay: v })}
                  />
                  <SwitchRow
                    title="Auto Picture-in-Picture"
                    checked={playerPreferences.autoPip}
                    onChange={(v) => updatePlayerPreferences({ autoPip: v })}
                  />
                  <SwitchRow
                    isLast
                    title="Remember Track Selections"
                    subtitle="Persist chosen audio & subtitle streams"
                    checked={playerPreferences.rememberSelections}
                    onChange={(v) => updatePlayerPreferences({ rememberSelections: v })}
                  />
                </div>
              </div>

              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--np-primary)] px-2 mb-2">
                  Player Interface
                </h2>
                <div className="flex flex-col gap-0.5">
                  <SliderRow
                    isFirst
                    title="Controls Auto-Hide Timeout"
                    valueLabel={`${playerPreferences.controllerAutoHideTimeout}s`}
                    min={1}
                    max={15}
                    step={1}
                    value={playerPreferences.controllerAutoHideTimeout}
                    onChange={(v) => updatePlayerPreferences({ controllerAutoHideTimeout: v })}
                  />
                  <ActionRow
                    title="Control Buttons Alignment"
                    valueText={playerPreferences.controlButtonsPosition}
                    onClick={() =>
                      setChoiceModal({
                        title: 'Control Buttons Alignment',
                        current: playerPreferences.controlButtonsPosition,
                        options: [
                          { value: ControlButtonsPosition.LEFT, label: 'Left' },
                          { value: ControlButtonsPosition.RIGHT, label: 'Right' },
                        ],
                        onSelect: (val) =>
                          updatePlayerPreferences({
                            controlButtonsPosition: val as ControlButtonsPosition,
                          }),
                      })
                    }
                  />
                  <SwitchRow
                    title="Show Remaining Time"
                    checked={playerPreferences.showRemainingTime}
                    onChange={(v) => updatePlayerPreferences({ showRemainingTime: v })}
                  />
                  <SwitchRow
                    title="Hide Button Backgrounds"
                    checked={playerPreferences.hidePlayerButtonsBackground}
                    onChange={(v) => updatePlayerPreferences({ hidePlayerButtonsBackground: v })}
                  />
                  <SwitchRow
                    isLast
                    title="Material You Controls"
                    checked={playerPreferences.useMaterialYouControls}
                    onChange={(v) => updatePlayerPreferences({ useMaterialYouControls: v })}
                  />
                </div>
              </div>
            </>
          )}

          {mode === 'DETAIL' && section === 'GESTURES' && (
            <>
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--np-primary)] px-2 mb-2">
                  Swipe Controls
                </h2>
                <div className="flex flex-col gap-0.5">
                  <SwitchRow
                    isFirst
                    title="Brightness Swipe (Left Side)"
                    checked={playerPreferences.enableBrightnessSwipeGesture}
                    onChange={(v) => updatePlayerPreferences({ enableBrightnessSwipeGesture: v })}
                  />
                  <SliderRow
                    title="Brightness Sensitivity"
                    valueLabel={`${Math.round(playerPreferences.brightnessGestureSensitivity * 100)}%`}
                    min={0.1}
                    max={1.0}
                    step={0.1}
                    value={playerPreferences.brightnessGestureSensitivity}
                    onChange={(v) => updatePlayerPreferences({ brightnessGestureSensitivity: v })}
                  />
                  <SwitchRow
                    title="Volume Swipe (Right Side)"
                    checked={playerPreferences.enableVolumeSwipeGesture}
                    onChange={(v) => updatePlayerPreferences({ enableVolumeSwipeGesture: v })}
                  />
                  <SliderRow
                    title="Volume Sensitivity"
                    valueLabel={`${Math.round(playerPreferences.volumeGestureSensitivity * 100)}%`}
                    min={0.1}
                    max={1.0}
                    step={0.1}
                    value={playerPreferences.volumeGestureSensitivity}
                    onChange={(v) => updatePlayerPreferences({ volumeGestureSensitivity: v })}
                  />
                  <SwitchRow
                    title="Horizontal Swipe to Seek"
                    checked={playerPreferences.useSeekControls}
                    onChange={(v) => updatePlayerPreferences({ useSeekControls: v })}
                  />
                  <SliderRow
                    isLast
                    title="Seek Sensitivity"
                    valueLabel={`${Math.round(playerPreferences.seekSensitivity * 100)}%`}
                    min={0.1}
                    max={1.0}
                    step={0.1}
                    value={playerPreferences.seekSensitivity}
                    onChange={(v) => updatePlayerPreferences({ seekSensitivity: v })}
                  />
                </div>
              </div>

              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--np-primary)] px-2 mb-2">
                  Tap, Zoom & Hold
                </h2>
                <div className="flex flex-col gap-0.5">
                  <ActionRow
                    isFirst
                    title="Double-Tap Gesture"
                    valueText={playerPreferences.doubleTapGesture.replace(/_/g, ' ')}
                    onClick={() =>
                      setChoiceModal({
                        title: 'Double-Tap Gesture',
                        current: playerPreferences.doubleTapGesture,
                        options: [
                          { value: DoubleTapGesture.BOTH, label: 'Play/Pause Center & Seek Edges' },
                          {
                            value: DoubleTapGesture.FAST_FORWARD_AND_REWIND,
                            label: 'Seek Forward / Rewind Only',
                          },
                          { value: DoubleTapGesture.PLAY_PAUSE, label: 'Play / Pause Only' },
                          { value: DoubleTapGesture.NONE, label: 'Disabled' },
                        ],
                        onSelect: (val) =>
                          updatePlayerPreferences({ doubleTapGesture: val as DoubleTapGesture }),
                      })
                    }
                  />
                  <SliderRow
                    title="Double-Tap Seek Increment"
                    valueLabel={`${playerPreferences.seekIncrement}s`}
                    min={5}
                    max={60}
                    step={5}
                    value={playerPreferences.seekIncrement}
                    onChange={(v) => updatePlayerPreferences({ seekIncrement: v })}
                  />
                  <SwitchRow
                    title="Long-Press Speed Boost"
                    subtitle="Hold player surface to temporarily speed up playback"
                    checked={playerPreferences.useLongPressControls}
                    onChange={(v) => updatePlayerPreferences({ useLongPressControls: v })}
                  />
                  <SliderRow
                    title="Long-Press Speed"
                    valueLabel={`${playerPreferences.longPressControlsSpeed.toFixed(1)}×`}
                    min={1.5}
                    max={4.0}
                    step={0.25}
                    value={playerPreferences.longPressControlsSpeed}
                    onChange={(v) => updatePlayerPreferences({ longPressControlsSpeed: v })}
                  />
                  <SwitchRow
                    isLast
                    title="Zoom & Pan Controls"
                    checked={playerPreferences.useZoomControls}
                    onChange={(v) => updatePlayerPreferences({ useZoomControls: v })}
                  />
                </div>
              </div>
            </>
          )}

          {mode === 'DETAIL' && section === 'AUDIO' && (
            <div className="flex flex-col gap-0.5">
              <ActionRow
                isFirst
                title="Preferred Audio Language"
                valueText={
                  LANGUAGE_OPTIONS.find((l) => l.value === playerPreferences.preferredAudioLanguage)
                    ?.label || 'System Default'
                }
                onClick={() =>
                  setChoiceModal({
                    title: 'Preferred Audio Language',
                    current: playerPreferences.preferredAudioLanguage,
                    options: LANGUAGE_OPTIONS,
                    onSelect: (val) => updatePlayerPreferences({ preferredAudioLanguage: val }),
                  })
                }
              />
              <SwitchRow
                title="Pause on Headset Disconnect"
                checked={playerPreferences.pauseOnHeadsetDisconnect}
                onChange={(v) => updatePlayerPreferences({ pauseOnHeadsetDisconnect: v })}
              />
              <SwitchRow
                title="Require Audio Focus"
                checked={playerPreferences.requireAudioFocus}
                onChange={(v) => updatePlayerPreferences({ requireAudioFocus: v })}
              />
              <SwitchRow
                isLast
                title="Volume Boost"
                subtitle="Amplify quiet audio streams using Web Audio gain"
                checked={playerPreferences.enableVolumeBoost}
                onChange={(v) => updatePlayerPreferences({ enableVolumeBoost: v })}
              />
            </div>
          )}

          {mode === 'DETAIL' && section === 'SUBTITLE' && (
            <div className="flex flex-col gap-0.5">
              <ActionRow
                isFirst
                title="Preferred Subtitle Language"
                valueText={
                  LANGUAGE_OPTIONS.find(
                    (l) => l.value === playerPreferences.preferredSubtitleLanguage,
                  )?.label || 'System Default'
                }
                onClick={() =>
                  setChoiceModal({
                    title: 'Preferred Subtitle Language',
                    current: playerPreferences.preferredSubtitleLanguage,
                    options: LANGUAGE_OPTIONS,
                    onSelect: (val) => updatePlayerPreferences({ preferredSubtitleLanguage: val }),
                  })
                }
              />
              <ActionRow
                title="Subtitle Font"
                valueText={playerPreferences.subtitleFont.replace(/_/g, ' ')}
                onClick={() =>
                  setChoiceModal({
                    title: 'Subtitle Font',
                    current: playerPreferences.subtitleFont,
                    options: [
                      { value: SubtitleFont.DEFAULT, label: 'Default' },
                      { value: SubtitleFont.SANS_SERIF, label: 'Sans Serif' },
                      { value: SubtitleFont.SERIF, label: 'Serif' },
                      { value: SubtitleFont.MONOSPACE, label: 'Monospace' },
                    ],
                    onSelect: (val) => updatePlayerPreferences({ subtitleFont: val as SubtitleFont }),
                  })
                }
              />
              <SliderRow
                title="Subtitle Text Size"
                valueLabel={`${playerPreferences.subtitleTextSize}px`}
                min={14}
                max={40}
                step={2}
                value={playerPreferences.subtitleTextSize}
                onChange={(v) => updatePlayerPreferences({ subtitleTextSize: v })}
              />
              <SwitchRow
                title="Bold Text"
                checked={playerPreferences.subtitleTextBold}
                onChange={(v) => updatePlayerPreferences({ subtitleTextBold: v })}
              />
              <SwitchRow
                title="Subtitle Background Box"
                checked={playerPreferences.subtitleBackground}
                onChange={(v) => updatePlayerPreferences({ subtitleBackground: v })}
              />
              <SwitchRow
                title="Apply Embedded Styles"
                checked={playerPreferences.applyEmbeddedStyles}
                onChange={(v) => updatePlayerPreferences({ applyEmbeddedStyles: v })}
              />
              <ActionRow
                isLast
                title="Reset Vertical Subtitle Offset"
                valueText={`${playerPreferences.subtitleOffsetY}px`}
                onClick={() => {
                  updatePlayerPreferences({ subtitleOffsetY: 0 });
                  showToast('Subtitle vertical position reset');
                }}
              />
            </div>
          )}

          {mode === 'DETAIL' && section === 'GENERAL' && (
            <>
              <input
                ref={importInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleImportFile}
              />
              <div className="flex flex-col gap-0.5">
                <ActionRow
                  isFirst
                  title="Export Settings Backup"
                  subtitle="Download preferences as JSON"
                  icon={<Download className="w-5 h-5" />}
                  onClick={handleExport}
                />
                <ActionRow
                  title="Restore Settings Backup"
                  subtitle="Import a previously saved JSON backup"
                  icon={<Upload className="w-5 h-5" />}
                  onClick={() => importInputRef.current?.click()}
                />
                <ActionRow
                  isLast
                  title="Reset All Settings"
                  subtitle="Restore application and player defaults"
                  icon={<RotateCcw className="w-5 h-5 text-[var(--np-error)]" />}
                  danger
                  onClick={() => setConfirmReset(true)}
                />
              </div>
            </>
          )}

          {mode === 'DETAIL' && section === 'ABOUT' && (
            <div className="flex flex-col gap-0.5">
              <div className="px-4 py-5 rounded-t-2xl rounded-b-md bg-[var(--np-surface-container-low)] flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[var(--np-primary)] text-[var(--np-on-primary)] flex items-center justify-center font-bold text-lg shrink-0">
                  NP
                </div>
                <div>
                  <div className="text-lg font-bold">Next Player</div>
                  <div className="text-xs text-[var(--np-on-surface-variant)] font-mono-tabular">
                    Version 0.21.0 · Web Edition
                  </div>
                </div>
              </div>
              <div className="px-4 py-3.5 rounded-md bg-[var(--np-surface-container-low)]">
                <div className="text-sm font-medium">License</div>
                <div className="text-xs text-[var(--np-on-surface-variant)] mt-0.5">
                  GNU General Public License v3.0 (GPLv3)
                </div>
              </div>
              <ActionRow
                isLast
                title="Open Source Libraries"
                subtitle="View dependencies and attribution"
                onClick={() => pushRoute({ name: 'SETTINGS_LIBRARIES' })}
              />
            </div>
          )}
        </div>
      </div>

      <NextDialog
        open={Boolean(choiceModal)}
        onClose={() => setChoiceModal(null)}
        title={choiceModal?.title}
      >
        <div className="space-y-1 pb-3">
          {choiceModal?.options.map((opt) => {
            const active = choiceModal.current === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  choiceModal.onSelect(opt.value);
                  setChoiceModal(null);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[var(--np-primary-container)] text-[var(--np-on-primary-container)]'
                    : 'hover:bg-[var(--np-surface-container)]'
                }`}
              >
                <span>{opt.label}</span>
                {active && <Check className="w-4 h-4" />}
              </button>
            );
          })}
        </div>
      </NextDialog>

      <NextDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset All Settings?"
        actions={
          <>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-4 py-2 rounded-full text-sm font-medium text-[var(--np-on-surface-variant)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                resetAllPreferences();
                setConfirmReset(false);
              }}
              className="px-5 py-2 rounded-full text-sm font-medium bg-[var(--np-error)] text-[var(--np-on-error)]"
            >
              Reset
            </button>
          </>
        }
      >
        <p className="text-sm text-[var(--np-on-surface-variant)]">
          This restores all appearance, library, player, gesture, audio, and subtitle settings to their defaults.
        </p>
      </NextDialog>
    </div>
  );
};
