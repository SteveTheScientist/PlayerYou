import React, { useState } from 'react';
import {
  ApplicationPreferences,
  MediaLayoutMode,
  MediaViewMode,
  SortBy,
  SortOrder,
} from '../../types/models';
import { NextDialog } from './NextDialog';
import { ArrowDown, ArrowUp, Folder, FolderTree, LayoutGrid, List, Video as VideoIcon } from 'lucide-react';

interface QuickSettingsDialogProps {
  open: boolean;
  onClose: () => void;
  preferences: ApplicationPreferences;
  onUpdate: (patch: Partial<ApplicationPreferences>) => void;
  networkMode?: boolean;
}

export const QuickSettingsDialog: React.FC<QuickSettingsDialogProps> = ({
  open,
  onClose,
  preferences,
  onUpdate,
  networkMode = false,
}) => {
  const [draft, setDraft] = useState(preferences);

  React.useEffect(() => {
    if (open) setDraft(preferences);
  }, [open, preferences]);

  const sortBy = networkMode ? draft.networkSortBy : draft.sortBy;
  const sortOrder = networkMode ? draft.networkSortOrder : draft.sortOrder;
  const layoutMode = networkMode ? draft.networkMediaLayoutMode : draft.mediaLayoutMode;

  const setSortBy = (by: SortBy) =>
    setDraft((p) => (networkMode ? { ...p, networkSortBy: by } : { ...p, sortBy: by }));
  const setSortOrder = (order: SortOrder) =>
    setDraft((p) => (networkMode ? { ...p, networkSortOrder: order } : { ...p, sortOrder: order }));
  const setLayoutMode = (mode: MediaLayoutMode) =>
    setDraft((p) =>
      networkMode ? { ...p, networkMediaLayoutMode: mode } : { ...p, mediaLayoutMode: mode },
    );

  const sortOptions: Array<{ value: SortBy; label: string }> = [
    { value: SortBy.TITLE, label: 'Title' },
    ...(!networkMode ? [{ value: SortBy.LENGTH, label: 'Length' }] : []),
    { value: SortBy.DATE, label: 'Date' },
    { value: SortBy.SIZE, label: 'Size' },
    ...(!networkMode ? [{ value: SortBy.PATH, label: 'Path' }] : []),
  ];

  const fieldToggles: Array<{ key: keyof ApplicationPreferences; label: string }> = [
    { key: 'showThumbnailField', label: 'Thumbnail' },
    { key: 'showDurationField', label: 'Duration' },
    { key: 'showFolderDurationField', label: 'Folder Duration' },
    { key: 'showExtensionField', label: 'Extension' },
    { key: 'showPathField', label: 'Path' },
    { key: 'showResolutionField', label: 'Resolution' },
    { key: 'showSizeField', label: 'Size' },
  ];

  return (
    <NextDialog
      open={open}
      onClose={onClose}
      title="Quick Settings"
      maxWidthClass="max-w-lg"
      actions={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-sm font-medium text-[var(--np-on-surface-variant)] hover:bg-[var(--np-surface-container-highest)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdate(draft);
              onClose();
            }}
            className="px-5 py-2 rounded-full text-sm font-medium bg-[var(--np-primary)] text-[var(--np-on-primary)] hover:opacity-90"
          >
            Done
          </button>
        </>
      }
    >
      <div className="space-y-6 pb-2">
        {!networkMode && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--np-primary)] mb-2.5">
              View Mode
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {[
                { mode: MediaViewMode.FOLDERS, label: 'Folders', icon: <Folder className="w-4 h-4" /> },
                { mode: MediaViewMode.TREE, label: 'Tree', icon: <FolderTree className="w-4 h-4" /> },
                { mode: MediaViewMode.FILES, label: 'Files', icon: <VideoIcon className="w-4 h-4" /> },
              ].map((opt) => {
                const active = draft.mediaViewMode === opt.mode;
                return (
                  <button
                    key={opt.mode}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, mediaViewMode: opt.mode }))}
                    className={`flex flex-col items-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-[var(--np-secondary-container)] text-[var(--np-on-secondary-container)] border-[var(--np-primary)]/40'
                        : 'bg-[var(--np-surface-container)] text-[var(--np-on-surface-variant)] border-transparent hover:bg-[var(--np-surface-container-highest)]'
                    }`}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--np-primary)] mb-2.5">
            Layout
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {[
              { mode: MediaLayoutMode.LIST, label: 'List', icon: <List className="w-4 h-4" /> },
              { mode: MediaLayoutMode.GRID, label: 'Grid', icon: <LayoutGrid className="w-4 h-4" /> },
            ].map((opt) => {
              const active = layoutMode === opt.mode;
              return (
                <button
                  key={opt.mode}
                  type="button"
                  onClick={() => setLayoutMode(opt.mode)}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl text-sm font-medium border transition-colors ${
                    active
                      ? 'bg-[var(--np-secondary-container)] text-[var(--np-on-secondary-container)] border-[var(--np-primary)]/40'
                      : 'bg-[var(--np-surface-container)] text-[var(--np-on-surface-variant)] border-transparent hover:bg-[var(--np-surface-container-highest)]'
                  }`}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--np-primary)]">
              Sort By
            </h3>
            <button
              type="button"
              onClick={() =>
                setSortOrder(
                  sortOrder === SortOrder.ASCENDING ? SortOrder.DESCENDING : SortOrder.ASCENDING,
                )
              }
              className="flex items-center gap-1.5 text-xs font-medium text-[var(--np-primary)] px-2.5 py-1 rounded-full bg-[var(--np-primary)]/10"
            >
              {sortOrder === SortOrder.ASCENDING ? (
                <>
                  <ArrowUp className="w-3.5 h-3.5" />
                  <span>Ascending</span>
                </>
              ) : (
                <>
                  <ArrowDown className="w-3.5 h-3.5" />
                  <span>Descending</span>
                </>
              )}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {sortOptions.map((opt) => {
              const active = sortBy === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSortBy(opt.value)}
                  className={`py-2 px-3 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[var(--np-primary)] text-[var(--np-on-primary)]'
                      : 'bg-[var(--np-surface-container)] text-[var(--np-on-surface)] hover:bg-[var(--np-surface-container-highest)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {!networkMode && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--np-primary)] mb-2.5">
              Visible Fields
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {fieldToggles.map((f) => {
                const checked = Boolean(draft[f.key]);
                return (
                  <label
                    key={f.key}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--np-surface-container)] cursor-pointer text-sm"
                  >
                    <span>{f.label}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => setDraft((p) => ({ ...p, [f.key]: e.target.checked }))}
                      className="w-4 h-4 accent-[var(--np-primary)]"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </NextDialog>
  );
};
