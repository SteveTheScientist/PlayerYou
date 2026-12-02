import React from 'react';
import {
  ApplicationPreferences,
  Folder,
  MediaLayoutMode,
  Video,
} from '../../types/models';
import {
  formatDuration,
  formatFileSize,
  getDisplayName,
  getExtension,
  getPlayedPercentage,
  isVideoNew,
} from '../../utils/format';
import { Check, Film, Folder as FolderIcon } from 'lucide-react';

interface FolderItemProps {
  folder: Folder;
  preferences: ApplicationPreferences;
  isRecentlyPlayed: boolean;
  selected: boolean;
  selectionMode: boolean;
  isFirst: boolean;
  isLast: boolean;
  onClick: () => void;
  onLongPress: () => void;
}

export const FolderItem: React.FC<FolderItemProps> = ({
  folder,
  preferences,
  isRecentlyPlayed,
  selected,
  selectionMode,
  isFirst,
  isLast,
  onClick,
  onLongPress,
}) => {
  const isGrid = preferences.mediaLayoutMode === MediaLayoutMode.GRID;
  const radiusClass = isGrid
    ? 'rounded-2xl'
    : `${isFirst ? 'rounded-t-2xl' : 'rounded-t-md'} ${isLast ? 'rounded-b-2xl' : 'rounded-b-md'}`;

  const parts: string[] = [];
  if (folder.videosCount > 0) {
    parts.push(`${folder.videosCount} video${folder.videosCount === 1 ? '' : 's'}`);
  }
  if (folder.foldersCount > 0) {
    parts.push(`${folder.foldersCount} folder${folder.foldersCount === 1 ? '' : 's'}`);
  }
  if (preferences.showFolderDurationField && folder.totalDuration > 0) {
    parts.push(formatDuration(folder.totalDuration));
  }
  if (preferences.showSizeField && folder.totalSize > 0) {
    parts.push(formatFileSize(folder.totalSize));
  }

  return (
    <button
      type="button"
      onClick={onClick}
      onContextMenu={(e) => {
        e.preventDefault();
        onLongPress();
      }}
      className={`group w-full text-left transition-colors focus-visible:outline-2 focus-visible:outline-[var(--np-primary)] ${radiusClass} ${
        selected
          ? 'bg-[var(--np-secondary-container)] text-[var(--np-on-secondary-container)]'
          : 'bg-[var(--np-surface-container-low)] hover:bg-[var(--np-surface-container)]'
      } ${isGrid ? 'p-4 flex flex-col items-center text-center gap-2.5' : 'px-4 py-3 flex items-center gap-4'}`}
    >
      <div
        className={`relative flex items-center justify-center shrink-0 rounded-2xl ${
          isGrid ? 'w-16 h-14' : 'w-12 h-11'
        } ${
          selected
            ? 'bg-[var(--np-primary)] text-[var(--np-on-primary)]'
            : 'bg-[var(--np-surface-container-high)] text-[var(--np-primary)]'
        }`}
      >
        {selected ? <Check className="w-6 h-6" /> : <FolderIcon className="w-6 h-6 fill-current/15" />}
        {selectionMode && !selected && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-[var(--np-outline)] bg-[var(--np-surface)]" />
        )}
      </div>

      <div className="min-w-0 flex-1 w-full">
        <div
          className={`text-sm sm:text-base font-medium leading-snug truncate ${
            isRecentlyPlayed ? 'text-[var(--np-primary)]' : ''
          }`}
        >
          {folder.name}
        </div>
        {preferences.showPathField && !isGrid && (
          <div className="text-xs text-[var(--np-on-surface-variant)] truncate mt-0.5 font-mono-tabular">
            {folder.path}
          </div>
        )}
        <div className="text-xs text-[var(--np-on-surface-variant)] mt-1 flex flex-wrap items-center gap-x-1.5 font-mono-tabular justify-start">
          <span className={isGrid ? 'mx-auto' : ''}>{parts.join(' · ')}</span>
          {folder.newVideosCount > 0 && (
            <span className="text-[var(--np-primary)] font-semibold">
              · {folder.newVideosCount} new
            </span>
          )}
        </div>
      </div>
    </button>
  );
};

interface VideoItemProps {
  video: Video;
  preferences: ApplicationPreferences;
  isRecentlyPlayed: boolean;
  selected: boolean;
  selectionMode: boolean;
  isFirst: boolean;
  isLast: boolean;
  forceLayout?: MediaLayoutMode;
  onClick: () => void;
  onLongPress?: () => void;
}

export const VideoItem: React.FC<VideoItemProps> = ({
  video,
  preferences,
  isRecentlyPlayed,
  selected,
  selectionMode,
  isFirst,
  isLast,
  forceLayout,
  onClick,
  onLongPress,
}) => {
  const layout = forceLayout ?? preferences.mediaLayoutMode;
  const isGrid = layout === MediaLayoutMode.GRID;
  const radiusClass = isGrid
    ? 'rounded-2xl'
    : `${isFirst ? 'rounded-t-2xl' : 'rounded-t-md'} ${isLast ? 'rounded-b-2xl' : 'rounded-b-md'}`;

  const title = preferences.showExtensionField
    ? video.nameWithExtension
    : getDisplayName(video.nameWithExtension);
  const ext = getExtension(video.nameWithExtension).toUpperCase();
  const playedRatio = preferences.showPlayedProgress ? getPlayedPercentage(video) : null;
  const isNew = isVideoNew(video, preferences.newVideoThresholdDays);

  const metaParts: string[] = [];
  if (preferences.showResolutionField && video.height > 0) {
    metaParts.push(`${video.height}p`);
  }
  if (preferences.showSizeField && video.size > 0) {
    metaParts.push(formatFileSize(video.size));
  }
  if (!preferences.showExtensionField && ext) {
    metaParts.push(ext);
  }
  if (isNew) {
    metaParts.push('New');
  }

  return (
    <button
      type="button"
      onClick={onClick}
      onContextMenu={(e) => {
        if (!onLongPress) return;
        e.preventDefault();
        onLongPress();
      }}
      className={`group w-full text-left transition-colors focus-visible:outline-2 focus-visible:outline-[var(--np-primary)] ${radiusClass} ${
        selected
          ? 'bg-[var(--np-secondary-container)] text-[var(--np-on-secondary-container)]'
          : 'bg-[var(--np-surface-container-low)] hover:bg-[var(--np-surface-container)]'
      } ${isGrid ? 'p-2.5 flex flex-col gap-2' : 'px-3.5 py-2.5 flex items-center gap-3.5'}`}
    >
      {preferences.showThumbnailField && (
        <div
          className={`relative overflow-hidden bg-[var(--np-surface-container-high)] shrink-0 ${
            isGrid ? 'w-full aspect-video rounded-xl' : 'w-28 sm:w-32 aspect-[16/10] rounded-xl'
          }`}
        >
          {video.thumbnailUrl ? (
            <img
              src={video.thumbnailUrl}
              alt={title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[var(--np-on-surface-variant)]/60">
              <Film className="w-7 h-7" />
            </div>
          )}

          {preferences.showDurationField && video.duration > 0 && (
            <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/75 text-white text-[11px] font-mono-tabular leading-none">
              {formatDuration(video.duration)}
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

          {(selected || selectionMode) && (
            <div
              className={`absolute top-1.5 left-1.5 w-6 h-6 rounded-full flex items-center justify-center border transition-colors ${
                selected
                  ? 'bg-[var(--np-primary)] border-[var(--np-primary)] text-[var(--np-on-primary)]'
                  : 'bg-black/40 border-white/80 text-transparent'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
            </div>
          )}
        </div>
      )}

      {!preferences.showThumbnailField && selectionMode && (
        <div
          className={`w-6 h-6 rounded-full flex items-center justify-center border shrink-0 ${
            selected
              ? 'bg-[var(--np-primary)] border-[var(--np-primary)] text-[var(--np-on-primary)]'
              : 'border-[var(--np-outline)]'
          }`}
        >
          {selected && <Check className="w-3.5 h-3.5" />}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div
          className={`text-sm sm:text-base font-medium leading-snug line-clamp-2 ${
            isRecentlyPlayed ? 'text-[var(--np-primary)]' : ''
          }`}
        >
          {title}
        </div>
        {preferences.showPathField && !isGrid && (
          <div className="text-xs text-[var(--np-on-surface-variant)] truncate mt-0.5 font-mono-tabular">
            {video.parentPath}
          </div>
        )}
        <div className="text-xs text-[var(--np-on-surface-variant)] mt-1 font-mono-tabular truncate">
          {!preferences.showThumbnailField && preferences.showDurationField && video.duration > 0
            ? `${formatDuration(video.duration)}${metaParts.length ? ' · ' : ''}`
            : ''}
          {metaParts.join(' · ')}
        </div>
      </div>
    </button>
  );
};
