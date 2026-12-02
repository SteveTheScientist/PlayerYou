export enum ThemeConfig {
  SYSTEM = 'SYSTEM',
  LIGHT = 'LIGHT',
  DARK = 'DARK',
}

export enum MediaViewMode {
  FOLDERS = 'FOLDERS',
  TREE = 'TREE',
  FILES = 'FILES',
}

export enum MediaLayoutMode {
  LIST = 'LIST',
  GRID = 'GRID',
}

export enum SortBy {
  TITLE = 'TITLE',
  LENGTH = 'LENGTH',
  PATH = 'PATH',
  SIZE = 'SIZE',
  DATE = 'DATE',
}

export enum SortOrder {
  ASCENDING = 'ASCENDING',
  DESCENDING = 'DESCENDING',
}

export interface SortConfig {
  by: SortBy;
  order: SortOrder;
}

export enum ThumbnailGenerationStrategy {
  FIRST_FRAME = 'FIRST_FRAME',
  FRAME_AT_PERCENTAGE = 'FRAME_AT_PERCENTAGE',
  HYBRID = 'HYBRID',
}

export enum Resume {
  YES = 'YES',
  NO = 'NO',
  ASK = 'ASK',
}

export enum ScreenOrientation {
  AUTOMATIC = 'AUTOMATIC',
  LANDSCAPE = 'LANDSCAPE',
  LANDSCAPE_REVERSE = 'LANDSCAPE_REVERSE',
  LANDSCAPE_AUTO = 'LANDSCAPE_AUTO',
  PORTRAIT = 'PORTRAIT',
  VIDEO_ORIENTATION = 'VIDEO_ORIENTATION',
}

export enum VideoContentScale {
  BEST_FIT = 'BEST_FIT',
  STRETCH = 'STRETCH',
  CROP = 'CROP',
  HUNDRED_PERCENT = 'HUNDRED_PERCENT',
}

export enum LoopMode {
  OFF = 'OFF',
  ALL = 'ALL',
  ONE = 'ONE',
}

export enum DoubleTapGesture {
  PLAY_PAUSE = 'PLAY_PAUSE',
  FAST_FORWARD_AND_REWIND = 'FAST_FORWARD_AND_REWIND',
  BOTH = 'BOTH',
  NONE = 'NONE',
}

export enum ControlButtonsPosition {
  LEFT = 'LEFT',
  RIGHT = 'RIGHT',
}

export enum SubtitleFont {
  DEFAULT = 'DEFAULT',
  SANS_SERIF = 'SANS_SERIF',
  SERIF = 'SERIF',
  MONOSPACE = 'MONOSPACE',
}

export enum DecoderMode {
  AUTO = 'AUTO',
  HARDWARE = 'HARDWARE',
  SOFTWARE = 'SOFTWARE',
}

export interface ApplicationPreferences {
  sortBy: SortBy;
  sortOrder: SortOrder;
  themeConfig: ThemeConfig;
  useHighContrastDarkTheme: boolean;
  useDynamicColors: boolean;
  markLastPlayedMedia: boolean;
  isHistoryPaused: boolean;
  includeNetworkWatchHistory: boolean;
  excludeFolders: string[];
  mediaViewMode: MediaViewMode;
  mediaLayoutMode: MediaLayoutMode;
  networkSortBy: SortBy;
  networkSortOrder: SortOrder;
  networkMediaLayoutMode: MediaLayoutMode;
  showDurationField: boolean;
  showFolderDurationField: boolean;
  showExtensionField: boolean;
  showPathField: boolean;
  showResolutionField: boolean;
  showSizeField: boolean;
  showThumbnailField: boolean;
  showPlayedProgress: boolean;
  newVideoThresholdDays: number;
  thumbnailGenerationStrategy: ThumbnailGenerationStrategy;
  thumbnailFramePosition: number;
}

export interface PlayerPreferences {
  resume: Resume;
  rememberPlayerBrightness: boolean;
  playerBrightness: number;
  minDurationForFastSeek: number;
  rememberSelections: boolean;
  playerScreenOrientation: ScreenOrientation;
  playerVideoZoom: VideoContentScale;
  defaultPlaybackSpeed: number;
  autoplay: boolean;
  enableTunneledPlayback: boolean;
  autoPip: boolean;
  autoBackgroundPlay: boolean;
  loopMode: LoopMode;
  enableVolumeSwipeGesture: boolean;
  enableBrightnessSwipeGesture: boolean;
  useSeekControls: boolean;
  useZoomControls: boolean;
  enablePanGesture: boolean;
  doubleTapGesture: DoubleTapGesture;
  useLongPressControls: boolean;
  longPressControlsSpeed: number;
  seekIncrement: number;
  seekSensitivity: number;
  volumeGestureSensitivity: number;
  brightnessGestureSensitivity: number;
  controllerAutoHideTimeout: number;
  controlButtonsPosition: ControlButtonsPosition;
  hidePlayerButtonsBackground: boolean;
  useMaterialYouControls: boolean;
  showRemainingTime: boolean;
  preferredAudioLanguage: string;
  pauseOnHeadsetDisconnect: boolean;
  requireAudioFocus: boolean;
  showSystemVolumePanel: boolean;
  enableVolumeBoost: boolean;
  useSystemCaptionStyle: boolean;
  preferredSubtitleLanguage: string;
  subtitleTextEncoding: string;
  subtitleTextSize: number;
  subtitleBackground: boolean;
  subtitleFont: SubtitleFont;
  subtitleTextBold: boolean;
  applyEmbeddedStyles: boolean;
  subtitleOffsetY: number;
}

export interface VideoStreamInfo {
  index: number;
  title?: string;
  codecName: string;
  language?: string;
  frameRate: number;
  bitrate: number;
  width: number;
  height: number;
}

export interface AudioStreamInfo {
  index: number;
  title?: string;
  codecName: string;
  language?: string;
  channelCount: number;
  sampleRate: number;
  bitrate: number;
}

export interface SubtitleCue {
  startMs: number;
  endMs: number;
  text: string;
}

export interface SubtitleStreamInfo {
  index: number;
  title?: string;
  codecName: string;
  language?: string;
  cues?: SubtitleCue[];
}

export interface Chapter {
  title: string;
  startTimeMs: number;
}

export interface Video {
  id: number;
  path: string;
  parentPath: string;
  duration: number;
  uriString: string;
  nameWithExtension: string;
  width: number;
  height: number;
  size: number;
  playbackPosition: number | null;
  dateModified: number;
  dateAdded: number;
  format?: string;
  lastPlayedAt?: number | null;
  thumbnailUrl?: string;
  isHidden?: boolean;
  hiddenAt?: number | null;
  isTrashed?: boolean;
  trashedAt?: number | null;
  isNetwork?: boolean;
  chapters?: Chapter[];
  videoStream?: VideoStreamInfo;
  audioStreams: AudioStreamInfo[];
  subtitleStreams: SubtitleStreamInfo[];
}

export interface Folder {
  name: string;
  path: string;
  dateModified: number;
  parentPath: string | null;
  totalSize: number;
  totalDuration: number;
  videosCount: number;
  foldersCount: number;
  newVideosCount: number;
}

export enum PlaylistType {
  LOCAL = 'LOCAL',
  M3U_URL = 'M3U_URL',
  M3U_FILE = 'M3U_FILE',
}

export interface PlaylistItem {
  id: number;
  position: number;
  uri: string;
  title: string | null;
  tvgLogo: string | null;
  duration: number;
  groupTitle: string | null;
  lastPlayedAt?: number | null;
}

export interface Playlist {
  id: number;
  name: string;
  type: PlaylistType;
  source: string | null;
  items: PlaylistItem[];
  lastRefreshedAt: number | null;
}

export enum NetworkProtocol {
  SMB = 'SMB',
  FTP = 'FTP',
  SFTP = 'SFTP',
  WEBDAV = 'WEBDAV',
}

export enum NetworkAuthentication {
  PASSWORD = 'PASSWORD',
  SSH_KEY = 'SSH_KEY',
}

export interface NetworkConnection {
  id: number;
  name: string;
  protocol: NetworkProtocol;
  host: string;
  port: number | null;
  path: string;
  username: string;
  password: string;
  useHttps: boolean;
  authentication: NetworkAuthentication;
  privateKeyFileName: string;
  privateKeyPassphrase: string;
  hostKeyFingerprint: string;
}

export interface NetworkFile {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  modified: number | null;
  streamUrl?: string;
  duration?: number;
  thumbnailUrl?: string;
}

export type TopLevelTab = 'MEDIA' | 'PLAYLISTS' | 'NETWORK' | 'MORE';

export type SettingsSection =
  | 'APPEARANCE'
  | 'MEDIA_LIBRARY'
  | 'PLAYER'
  | 'GESTURES'
  | 'AUDIO'
  | 'SUBTITLE'
  | 'GENERAL'
  | 'ABOUT';

export type RouteView =
  | { name: 'TOP_LEVEL'; tab: TopLevelTab }
  | { name: 'SEARCH' }
  | { name: 'VAULT' }
  | { name: 'HISTORY' }
  | { name: 'TRASH' }
  | { name: 'PLAYLIST_DETAIL'; playlistId: number }
  | { name: 'NETWORK_ADD'; connectionId?: number }
  | { name: 'NETWORK_BROWSE'; connectionId: number; path: string }
  | { name: 'SETTINGS' }
  | { name: 'SETTINGS_DETAIL'; section: SettingsSection }
  | { name: 'SETTINGS_FOLDERS' }
  | { name: 'SETTINGS_LIBRARIES' };

export interface PlayerSession {
  queue: Video[];
  currentIndex: number;
  playlistId?: number;
  startFromBeginning?: boolean;
}
