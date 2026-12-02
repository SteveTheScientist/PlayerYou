import React from 'react';
import { Video } from '../../types/models';
import { formatDate, formatDuration, formatFileSize } from '../../utils/format';
import { NextDialog } from './NextDialog';

interface MediaInfoDialogProps {
  video: Video | null;
  onClose: () => void;
}

export const MediaInfoDialog: React.FC<MediaInfoDialogProps> = ({ video, onClose }) => {
  if (!video) return null;

  const infoRows: Array<{ label: string; value: string }> = [
    { label: 'File Name', value: video.nameWithExtension },
    { label: 'Location', value: video.parentPath },
    { label: 'Format', value: video.format || 'Unknown' },
    { label: 'Size', value: `${formatFileSize(video.size)} (${video.size.toLocaleString()} bytes)` },
    { label: 'Duration', value: formatDuration(video.duration) },
    { label: 'Resolution', value: `${video.width} × ${video.height}` },
    { label: 'Modified', value: formatDate(video.dateModified, true) },
  ];

  return (
    <NextDialog
      open={Boolean(video)}
      onClose={onClose}
      title="Media Info"
      maxWidthClass="max-w-lg"
      actions={
        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2.5 rounded-full text-sm font-medium text-[var(--np-primary)] hover:bg-[var(--np-primary)]/10 transition-colors"
        >
          Close
        </button>
      }
    >
      <div className="space-y-5 pb-2">
        <div className="space-y-2.5">
          {infoRows.map((row) => (
            <div key={row.label} className="grid grid-cols-[110px_1fr] gap-3 text-sm">
              <span className="text-[var(--np-on-surface-variant)] font-medium">{row.label}</span>
              <span className="text-[var(--np-on-surface)] break-all font-mono-tabular">
                {row.value}
              </span>
            </div>
          ))}
        </div>

        {video.videoStream && (
          <div className="pt-3 border-t border-[var(--np-outline-variant)]/40">
            <h3 className="text-sm font-semibold text-[var(--np-primary)] mb-2">Video Stream</h3>
            <div className="text-sm text-[var(--np-on-surface-variant)] space-y-1 font-mono-tabular">
              <div>Codec: {video.videoStream.codecName}</div>
              <div>
                Resolution: {video.videoStream.width}×{video.videoStream.height} ·{' '}
                {video.videoStream.frameRate} fps
              </div>
              <div>Bitrate: {(video.videoStream.bitrate / 1_000_000).toFixed(1)} Mbps</div>
            </div>
          </div>
        )}

        {video.audioStreams.length > 0 && (
          <div className="pt-3 border-t border-[var(--np-outline-variant)]/40">
            <h3 className="text-sm font-semibold text-[var(--np-primary)] mb-2">
              Audio Streams ({video.audioStreams.length})
            </h3>
            <div className="space-y-2">
              {video.audioStreams.map((stream) => (
                <div
                  key={stream.index}
                  className="text-sm text-[var(--np-on-surface-variant)] font-mono-tabular"
                >
                  <div className="text-[var(--np-on-surface)] font-medium">
                    #{stream.index} {stream.title || 'Audio Track'}
                  </div>
                  <div>
                    {stream.codecName} · {stream.channelCount} ch ·{' '}
                    {(stream.sampleRate / 1000).toFixed(1)} kHz ·{' '}
                    {Math.round(stream.bitrate / 1000)} kbps
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {video.subtitleStreams.length > 0 && (
          <div className="pt-3 border-t border-[var(--np-outline-variant)]/40">
            <h3 className="text-sm font-semibold text-[var(--np-primary)] mb-2">
              Subtitle Streams ({video.subtitleStreams.length})
            </h3>
            <div className="space-y-1.5">
              {video.subtitleStreams.map((sub) => (
                <div key={sub.index} className="text-sm text-[var(--np-on-surface-variant)]">
                  #{sub.index} {sub.title || 'Subtitle'} · {sub.codecName}
                  {sub.language ? ` (${sub.language})` : ''}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </NextDialog>
  );
};
