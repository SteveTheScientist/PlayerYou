import { PlaylistItem } from '../types/models';

export interface ParsedM3UEntry {
  uri: string;
  title: string | null;
  tvgLogo: string | null;
  duration: number;
  groupTitle: string | null;
}

export function parseM3U(content: string): ParsedM3UEntry[] {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const entries: ParsedM3UEntry[] = [];
  let pendingMeta: Omit<ParsedM3UEntry, 'uri'> | null = null;

  for (const line of lines) {
    if (line.startsWith('#EXTM3U')) continue;

    if (line.startsWith('#EXTINF:')) {
      const rest = line.slice('#EXTINF:'.length);
      const commaIdx = rest.indexOf(',');
      const header = commaIdx >= 0 ? rest.slice(0, commaIdx) : rest;
      const title = commaIdx >= 0 ? rest.slice(commaIdx + 1).trim() || null : null;

      const durMatch = header.match(/^-?\d+/);
      const duration = durMatch ? parseInt(durMatch[0], 10) : -1;
      const logoMatch = header.match(/tvg-logo="([^"]*)"/i);
      const groupMatch = header.match(/group-title="([^"]*)"/i);

      pendingMeta = {
        title,
        tvgLogo: logoMatch ? logoMatch[1] || null : null,
        duration: Number.isFinite(duration) ? duration : -1,
        groupTitle: groupMatch ? groupMatch[1] || null : null,
      };
    } else if (!line.startsWith('#')) {
      entries.push({
        uri: line,
        title: pendingMeta?.title ?? (line.split('/').pop()?.split('?')[0] || null),
        tvgLogo: pendingMeta?.tvgLogo ?? null,
        duration: pendingMeta?.duration ?? -1,
        groupTitle: pendingMeta?.groupTitle ?? null,
      });
      pendingMeta = null;
    }
  }

  return entries;
}

export function toPlaylistItems(entries: ParsedM3UEntry[]): PlaylistItem[] {
  const baseId = Date.now();
  return entries.map((e, idx) => ({
    id: baseId + idx,
    position: idx,
    uri: e.uri,
    title: e.title,
    tvgLogo: e.tvgLogo,
    duration: e.duration,
    groupTitle: e.groupTitle,
    lastPlayedAt: null,
  }));
}
