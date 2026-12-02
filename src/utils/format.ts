import { Folder, Video } from '../types/models';

export function getDisplayName(nameWithExtension: string): string {
  const idx = nameWithExtension.lastIndexOf('.');
  return idx > 0 ? nameWithExtension.slice(0, idx) : nameWithExtension;
}

export function getExtension(nameWithExtension: string): string {
  const idx = nameWithExtension.lastIndexOf('.');
  return idx > 0 ? nameWithExtension.slice(idx + 1).toLowerCase() : '';
}

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '00:00';
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, i);
  return `${value >= 100 || i === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[i]}`;
}

export function formatDate(epochMillisOrSec: number, isSeconds = false): string {
  const ms = isSeconds ? epochMillisOrSec * 1000 : epochMillisOrSec;
  if (!ms) return 'Unknown';
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(ms));
}

export function formatDateTime(epochMillis: number): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(epochMillis));
}

export function getPlayedPercentage(video: Video): number | null {
  if (video.playbackPosition === null || video.playbackPosition === undefined) return null;
  if (video.duration <= 0) return null;
  if (video.playbackPosition < 0) return 1;
  return Math.min(1, Math.max(0, video.playbackPosition / video.duration));
}

export function isVideoNew(video: Video, thresholdDays: number): boolean {
  if (video.lastPlayedAt != null || thresholdDays <= 0) return false;
  const addedMs = video.dateAdded * 1000;
  const diff = Date.now() - addedMs;
  return diff >= 0 && diff <= thresholdDays * 24 * 60 * 60 * 1000;
}

export function buildFoldersFromVideos(videos: Video[], thresholdDays: number): Folder[] {
  const map = new Map<string, Video[]>();
  for (const v of videos) {
    const parent = v.parentPath || '/Storage';
    const existing = map.get(parent) ?? [];
    existing.push(v);
    map.set(parent, existing);
  }
  const folders: Folder[] = [];
  for (const [path, list] of map.entries()) {
    const name = path.split('/').filter(Boolean).pop() || 'Storage';
    const parentPath = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) || '/' : null;
    folders.push({
      name,
      path,
      parentPath,
      dateModified: Math.max(...list.map((v) => v.dateModified)),
      totalSize: list.reduce((acc, v) => acc + v.size, 0),
      totalDuration: list.reduce((acc, v) => acc + v.duration, 0),
      videosCount: list.length,
      foldersCount: 0,
      newVideosCount: list.filter((v) => isVideoNew(v, thresholdDays)).length,
    });
  }
  return folders;
}

export function findClosestFolder(folders: Folder[], videoPath: string): Folder | null {
  const lastSlash = videoPath.lastIndexOf('/');
  const videoDirectory = lastSlash >= 0 ? videoPath.slice(0, lastSlash) : '';
  let best: Folder | null = null;
  for (const folder of folders) {
    if (videoDirectory === folder.path || videoDirectory.startsWith(`${folder.path}/`)) {
      if (!best || folder.path.length > best.path.length) {
        best = folder;
      }
    }
  }
  return best;
}

export function getTreeLevel(
  videos: Video[],
  currentPath: string | null,
  thresholdDays: number,
  excludedFolders: string[],
): { folders: Folder[]; videos: Video[]; rootPath: string } {
  const visible = videos.filter(
    (v) =>
      !v.isHidden &&
      !v.isTrashed &&
      !excludedFolders.some((ex) => v.parentPath === ex || v.parentPath.startsWith(`${ex}/`)),
  );
  const rootPath = '/Storage';
  const activePath = currentPath ?? rootPath;

  const directVideos = visible.filter((v) => v.parentPath === activePath);
  const childFolderMap = new Map<string, Video[]>();

  for (const v of visible) {
    if (v.parentPath !== activePath && v.parentPath.startsWith(`${activePath}/`)) {
      const rest = v.parentPath.slice(activePath.length + 1);
      const nextSegment = rest.split('/')[0];
      if (nextSegment) {
        const childPath = `${activePath}/${nextSegment}`;
        const list = childFolderMap.get(childPath) ?? [];
        list.push(v);
        childFolderMap.set(childPath, list);
      }
    }
  }

  const folders: Folder[] = [];
  for (const [path, list] of childFolderMap.entries()) {
    const subFolders = new Set(
      list.map((v) => v.parentPath).filter((p) => p !== path && p.startsWith(`${path}/`)),
    );
    folders.push({
      name: path.split('/').filter(Boolean).pop() || 'Folder',
      path,
      parentPath: activePath,
      dateModified: Math.max(...list.map((v) => v.dateModified)),
      totalSize: list.reduce((acc, v) => acc + v.size, 0),
      totalDuration: list.reduce((acc, v) => acc + v.duration, 0),
      videosCount: list.filter((v) => v.parentPath === path).length,
      foldersCount: subFolders.size,
      newVideosCount: list.filter((v) => isVideoNew(v, thresholdDays)).length,
    });
  }

  return { folders, videos: directVideos, rootPath };
}
