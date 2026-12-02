import { Folder, NetworkFile, SortBy, SortOrder, Video } from '../types/models';

export function naturalStringCompare(a: string, b: string): number {
  const regex = /(\d+|\D+)/g;
  const chunksA = a.toLowerCase().match(regex) ?? [];
  const chunksB = b.toLowerCase().match(regex) ?? [];
  const len = Math.min(chunksA.length, chunksB.length);

  for (let i = 0; i < len; i++) {
    const partA = chunksA[i];
    const partB = chunksB[i];
    const isNumA = /^\d+$/.test(partA);
    const isNumB = /^\d+$/.test(partB);

    if (isNumA && isNumB) {
      const strippedA = partA.replace(/^0+/, '') || '0';
      const strippedB = partB.replace(/^0+/, '') || '0';
      if (strippedA.length !== strippedB.length) {
        return strippedA.length - strippedB.length;
      }
      const cmp = strippedA.localeCompare(strippedB);
      if (cmp !== 0) return cmp;
      if (partA.length !== partB.length) {
        return partA.length - partB.length;
      }
    } else {
      const cmp = partA.localeCompare(partB);
      if (cmp !== 0) return cmp;
    }
  }
  return chunksA.length - chunksB.length;
}

export function sortVideos(videos: Video[], sortBy: SortBy, sortOrder: SortOrder): Video[] {
  const dir = sortOrder === SortOrder.ASCENDING ? 1 : -1;
  return [...videos].sort((a, b) => {
    switch (sortBy) {
      case SortBy.TITLE:
        return dir * naturalStringCompare(a.nameWithExtension, b.nameWithExtension);
      case SortBy.LENGTH:
        return dir * (a.duration - b.duration);
      case SortBy.PATH:
        return dir * naturalStringCompare(a.path, b.path);
      case SortBy.SIZE:
        return dir * (a.size - b.size);
      case SortBy.DATE:
        return dir * (a.dateModified - b.dateModified);
    }
  });
}

export function sortFolders(folders: Folder[], sortBy: SortBy, sortOrder: SortOrder): Folder[] {
  const dir = sortOrder === SortOrder.ASCENDING ? 1 : -1;
  return [...folders].sort((a, b) => {
    switch (sortBy) {
      case SortBy.TITLE:
        return dir * naturalStringCompare(a.name, b.name);
      case SortBy.LENGTH:
        return dir * (a.totalDuration - b.totalDuration);
      case SortBy.PATH:
        return dir * naturalStringCompare(a.path, b.path);
      case SortBy.SIZE:
        return dir * (a.totalSize - b.totalSize);
      case SortBy.DATE:
        return dir * (a.dateModified - b.dateModified);
    }
  });
}

export function sortNetworkFiles(
  files: NetworkFile[],
  sortBy: SortBy,
  sortOrder: SortOrder,
): NetworkFile[] {
  const dir = sortOrder === SortOrder.ASCENDING ? 1 : -1;
  return [...files].sort((a, b) => {
    if (a.isDirectory !== b.isDirectory) {
      return a.isDirectory ? -1 : 1;
    }
    switch (sortBy) {
      case SortBy.TITLE:
      case SortBy.LENGTH:
        return dir * naturalStringCompare(a.name, b.name);
      case SortBy.PATH:
        return dir * naturalStringCompare(a.path, b.path);
      case SortBy.SIZE:
        return dir * (a.size - b.size);
      case SortBy.DATE:
        return dir * ((a.modified ?? 0) - (b.modified ?? 0));
    }
  });
}
