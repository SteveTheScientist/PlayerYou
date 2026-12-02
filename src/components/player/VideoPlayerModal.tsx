import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../store/AppContext';
import {
  ControlButtonsPosition,
  DecoderMode,
  DoubleTapGesture,
  LoopMode,
  Resume,
  SubtitleCue,
  SubtitleFont,
  SubtitleStreamInfo,
  VideoContentScale,
} from '../../types/models';
import { formatDuration, getDisplayName } from '../../utils/format';
import { parseSubtitles } from '../../utils/subtitleParser';
import { MediaInfoDialog } from '../ui/MediaInfoDialog';
import { NextDialog } from '../ui/NextDialog';
import {
  ArrowLeft,
  AudioLines,
  Bookmark,
  Check,
  FastForward,
  Film,
  Gauge,
  Info,
  ListVideo,
  Lock,
  LockOpen,
  Maximize,
  Minimize,
  MoreVertical,
  Pause,
  PictureInPicture2,
  Play,
  Repeat,
  Repeat1,
  Rewind,
  RotateCcw,
  Scaling,
  Shuffle,
  SkipBack,
  SkipForward,
  Subtitles,
  Sun,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

type ActiveSheet =
  | null
  | 'AUDIO'
  | 'SUBTITLE'
  | 'SPEED'
  | 'SCALE'
  | 'CHAPTERS'
  | 'QUEUE'
  | 'DECODER'
  | 'MORE';

const SPEED_PRESETS = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5, 3.0, 4.0];

const SCALE_LABELS: Record<VideoContentScale, string> = {
  [VideoContentScale.BEST_FIT]: 'Best Fit',
  [VideoContentScale.CROP]: 'Crop',
  [VideoContentScale.STRETCH]: 'Stretch',
  [VideoContentScale.HUNDRED_PERCENT]: '100%',
};

export const VideoPlayerModal: React.FC = () => {
  const {
    playerSession,
    playerPreferences,
    updatePlayerPreferences,
    closePlayer,
    setPlayerIndex,
    recordPlaybackProgress,
    markPlaylistItemPlayed,
    showToast,
  } = useApp();

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const subInputRef = useRef<HTMLInputElement>(null);

  const currentVideo = playerSession ? playerSession.queue[playerSession.currentIndex] : null;
  const isDemoStream = currentVideo ? currentVideo.uriString.startsWith('demo://') : false;

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTimeMs, setCurrentTimeMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [speed, setSpeed] = useState(playerPreferences.defaultPlaybackSpeed);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [brightness, setBrightness] = useState(
    playerPreferences.rememberPlayerBrightness ? playerPreferences.playerBrightness : 1.0,
  );
  const [videoScale, setVideoScale] = useState<VideoContentScale>(playerPreferences.playerVideoZoom);
  const [loopMode, setLoopMode] = useState<LoopMode>(playerPreferences.loopMode);
  const [shuffled, setShuffled] = useState(false);
  const [decoderMode, setDecoderMode] = useState<DecoderMode>(DecoderMode.AUTO);

  const [controlsVisible, setControlsVisible] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [showMediaInfo, setShowMediaInfo] = useState(false);
  const [resumePromptMs, setResumePromptMs] = useState<number | null>(null);

  const [selectedAudioIndex, setSelectedAudioIndex] = useState<number>(1);
  const [selectedSubtitleIndex, setSelectedSubtitleIndex] = useState<number | null>(null);
  const [externalSubtitles, setExternalSubtitles] = useState<SubtitleStreamInfo[]>([]);
  const [subtitleDelayMs, setSubtitleDelayMs] = useState(0);

  const [doubleTapFeedback, setDoubleTapFeedback] = useState<{
    side: 'left' | 'right' | 'center';
    label: string;
  } | null>(null);
  const [gestureHud, setGestureHud] = useState<{
    type: 'brightness' | 'volume' | 'seek';
    label: string;
    ratio?: number;
  } | null>(null);
  const [longPressActive, setLongPressActive] = useState(false);

  const lastTapRef = useRef<{ time: number; x: number } | null>(null);
  const singleTapTimerRef = useRef<number | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    startTimeMs: number;
    startVolume: number;
    startBrightness: number;
    mode: 'none' | 'seek' | 'volume' | 'brightness';
    seekTargetMs: number;
  } | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const persistProgress = useCallback(
    (completed = false) => {
      if (!currentVideo) return;
      recordPlaybackProgress(currentVideo.uriString, currentTimeMs, durationMs || currentVideo.duration, completed);
    },
    [currentVideo, currentTimeMs, durationMs, recordPlaybackProgress],
  );

  useEffect(() => {
    if (!currentVideo) return;
    const baseDuration = currentVideo.duration > 0 ? currentVideo.duration : 180_000;
    setDurationMs(baseDuration);
    setSpeed(playerPreferences.defaultPlaybackSpeed);
    setExternalSubtitles([]);
    setSubtitleDelayMs(0);

    const prefAudio = playerPreferences.preferredAudioLanguage
      ? currentVideo.audioStreams.find((s) => s.language === playerPreferences.preferredAudioLanguage)
      : undefined;
    setSelectedAudioIndex(prefAudio?.index ?? currentVideo.audioStreams[0]?.index ?? 1);

    const prefSub = playerPreferences.preferredSubtitleLanguage
      ? currentVideo.subtitleStreams.find((s) => s.language === playerPreferences.preferredSubtitleLanguage)
      : currentVideo.subtitleStreams[0];
    setSelectedSubtitleIndex(prefSub ? prefSub.index : null);

    const savedPos = currentVideo.playbackPosition;
    const canResume =
      !playerSession?.startFromBeginning &&
      savedPos !== null &&
      savedPos > 2000 &&
      (baseDuration === 0 || savedPos < baseDuration - 3000);

    let initialPos = 0;
    if (canResume && savedPos) {
      if (playerPreferences.resume === Resume.YES) {
        initialPos = savedPos;
        setResumePromptMs(null);
      } else if (playerPreferences.resume === Resume.ASK) {
        setResumePromptMs(savedPos);
      } else {
        setResumePromptMs(null);
      }
    } else {
      setResumePromptMs(null);
    }

    setCurrentTimeMs(initialPos);
    setIsPlaying(true);
    setControlsVisible(true);

    if (playerSession?.playlistId) {
      markPlaylistItemPlayed(playerSession.playlistId, currentVideo.id);
    }

    if (!currentVideo.uriString.startsWith('demo://') && videoRef.current) {
      const el = videoRef.current;
      el.currentTime = initialPos / 1000;
      el.playbackRate = playerPreferences.defaultPlaybackSpeed;
      el.volume = muted ? 0 : volume;
      el.play().catch(() => {
        setIsPlaying(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentVideo?.uriString, playerSession?.currentIndex]);

  useEffect(() => {
    if (!currentVideo) return;
    const interval = window.setInterval(() => {
      if (currentTimeMs > 0) {
        recordPlaybackProgress(currentVideo.uriString, currentTimeMs, durationMs || currentVideo.duration, false);
      }
    }, 3000);
    return () => window.clearInterval(interval);
  }, [currentVideo, currentTimeMs, durationMs, recordPlaybackProgress]);

  const handleTrackCompleted = useCallback(() => {
    if (!playerSession || !currentVideo) return;
    recordPlaybackProgress(currentVideo.uriString, durationMs, durationMs, true);

    if (loopMode === LoopMode.ONE) {
      setCurrentTimeMs(0);
      if (!isDemoStream && videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play().catch(() => {});
      }
      setIsPlaying(true);
      return;
    }

    const queueLen = playerSession.queue.length;
    if (shuffled && queueLen > 1) {
      let nextIdx = Math.floor(Math.random() * queueLen);
      if (nextIdx === playerSession.currentIndex) {
        nextIdx = (nextIdx + 1) % queueLen;
      }
      setPlayerIndex(nextIdx);
      return;
    }

    if (playerPreferences.autoplay && playerSession.currentIndex < queueLen - 1) {
      setPlayerIndex(playerSession.currentIndex + 1);
      return;
    }

    if (loopMode === LoopMode.ALL && queueLen > 0) {
      setPlayerIndex(0);
      return;
    }

    setIsPlaying(false);
    setControlsVisible(true);
  }, [
    playerSession,
    currentVideo,
    durationMs,
    loopMode,
    isDemoStream,
    shuffled,
    playerPreferences.autoplay,
    recordPlaybackProgress,
    setPlayerIndex,
  ]);

  useEffect(() => {
    if (!currentVideo || !isDemoStream || !isPlaying) return;
    const effectiveSpeed = longPressActive ? playerPreferences.longPressControlsSpeed : speed;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = (now - last) * effectiveSpeed;
      last = now;
      setCurrentTimeMs((prev) => {
        const next = prev + delta;
        if (durationMs > 0 && next >= durationMs) {
          window.setTimeout(() => handleTrackCompleted(), 0);
          return durationMs;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [
    currentVideo,
    isDemoStream,
    isPlaying,
    speed,
    longPressActive,
    playerPreferences.longPressControlsSpeed,
    durationMs,
    handleTrackCompleted,
  ]);

  useEffect(() => {
    if (!videoRef.current || isDemoStream) return;
    const effectiveSpeed = longPressActive ? playerPreferences.longPressControlsSpeed : speed;
    videoRef.current.playbackRate = effectiveSpeed;
    const boosted = playerPreferences.enableVolumeBoost ? Math.min(1, volume * 1.15) : volume;
    videoRef.current.volume = muted ? 0 : boosted;
  }, [speed, longPressActive, playerPreferences.longPressControlsSpeed, playerPreferences.enableVolumeBoost, volume, muted, isDemoStream]);

  const bumpAutoHide = useCallback(() => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    if (!isPlaying || activeSheet !== null || showMediaInfo || isLocked) return;
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, playerPreferences.controllerAutoHideTimeout * 1000);
  }, [isPlaying, activeSheet, showMediaInfo, isLocked, playerPreferences.controllerAutoHideTimeout]);

  useEffect(() => {
    if (controlsVisible) bumpAutoHide();
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [controlsVisible, bumpAutoHide]);

  const seekTo = useCallback(
    (targetMs: number) => {
      const clamped = Math.max(0, Math.min(durationMs || 0, targetMs));
      setCurrentTimeMs(clamped);
      if (!isDemoStream && videoRef.current) {
        videoRef.current.currentTime = clamped / 1000;
      }
      bumpAutoHide();
    },
    [durationMs, isDemoStream, bumpAutoHide],
  );

  const togglePlayPause = useCallback(() => {
    setIsPlaying((prev) => {
      const next = !prev;
      if (!isDemoStream && videoRef.current) {
        if (next) videoRef.current.play().catch(() => {});
        else videoRef.current.pause();
      }
      return next;
    });
    bumpAutoHide();
  }, [isDemoStream, bumpAutoHide]);

  const handleClose = useCallback(() => {
    persistProgress(false);
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    closePlayer();
  }, [persistProgress, closePlayer]);

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current
        .requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch(() => {});
    } else {
      document
        .exitFullscreen()
        .then(() => setIsFullscreen(false))
        .catch(() => {});
    }
  }, []);

  const handlePiP = async () => {
    if (isDemoStream || !videoRef.current || !document.pictureInPictureEnabled) {
      showToast('Picture-in-Picture is available for local or HTTP video files');
      return;
    }
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await videoRef.current.requestPictureInPicture();
      }
    } catch {
      showToast('Could not enter Picture-in-Picture mode');
    }
  };

  useEffect(() => {
    if (!playerSession) return;
    const onKey = (e: KeyboardEvent) => {
      if (showMediaInfo || activeSheet !== null) {
        if (e.key === 'Escape') {
          setActiveSheet(null);
          setShowMediaInfo(false);
        }
        return;
      }
      switch (e.key) {
        case ' ':
        case 'k':
        case 'K':
          e.preventDefault();
          if (!isLocked) togglePlayPause();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          if (!isLocked) seekTo(currentTimeMs - playerPreferences.seekIncrement * 1000);
          break;
        case 'ArrowRight':
          e.preventDefault();
          if (!isLocked) seekTo(currentTimeMs + playerPreferences.seekIncrement * 1000);
          break;
        case 'ArrowUp':
          e.preventDefault();
          if (!isLocked) setVolume((v) => Math.min(1, v + 0.1));
          break;
        case 'ArrowDown':
          e.preventDefault();
          if (!isLocked) setVolume((v) => Math.max(0, v - 0.1));
          break;
        case 'f':
        case 'F':
          e.preventDefault();
          toggleFullscreen();
          break;
        case 'm':
        case 'M':
          e.preventDefault();
          setMuted((m) => !m);
          break;
        case 'l':
        case 'L':
          e.preventDefault();
          setIsLocked((l) => !l);
          break;
        case 'Escape':
          e.preventDefault();
          if (isLocked) setIsLocked(false);
          else handleClose();
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    playerSession,
    showMediaInfo,
    activeSheet,
    isLocked,
    currentTimeMs,
    playerPreferences.seekIncrement,
    togglePlayPause,
    seekTo,
    toggleFullscreen,
    handleClose,
  ]);

  const allSubtitleStreams = useMemo(() => {
    if (!currentVideo) return externalSubtitles;
    return [...currentVideo.subtitleStreams, ...externalSubtitles];
  }, [currentVideo, externalSubtitles]);

  const activeCueText = useMemo(() => {
    if (selectedSubtitleIndex === null) return null;
    const stream = allSubtitleStreams.find((s) => s.index === selectedSubtitleIndex);
    if (!stream?.cues) return null;
    const adjustedMs = currentTimeMs - subtitleDelayMs;
    const cue = stream.cues.find((c: SubtitleCue) => adjustedMs >= c.startMs && adjustedMs <= c.endMs);
    return cue?.text ?? null;
  }, [allSubtitleStreams, selectedSubtitleIndex, currentTimeMs, subtitleDelayMs]);

  const currentChapter = useMemo(() => {
    if (!currentVideo?.chapters || currentVideo.chapters.length === 0) return null;
    const sorted = [...currentVideo.chapters].sort((a, b) => a.startTimeMs - b.startTimeMs);
    let active = sorted[0];
    for (const ch of sorted) {
      if (currentTimeMs >= ch.startTimeMs) active = ch;
    }
    return active;
  }, [currentVideo, currentTimeMs]);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (activeSheet !== null || showMediaInfo) return;

    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startTimeMs: currentTimeMs,
      startVolume: volume,
      startBrightness: brightness,
      mode: 'none',
      seekTargetMs: currentTimeMs,
    };

    if (!isLocked && playerPreferences.useLongPressControls) {
      if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = window.setTimeout(() => {
        if (dragStateRef.current?.mode === 'none') {
          setLongPressActive(true);
        }
      }, 450);
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || isLocked) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (drag.mode === 'none') {
      if (absX < 18 && absY < 18) return;
      if (longPressTimerRef.current) {
        window.clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
      const rect = e.currentTarget.getBoundingClientRect();
      if (absX > absY && playerPreferences.useSeekControls) {
        drag.mode = 'seek';
      } else if (absY >= absX) {
        const isLeftHalf = drag.startX - rect.left < rect.width / 2;
        if (isLeftHalf && playerPreferences.enableBrightnessSwipeGesture) {
          drag.mode = 'brightness';
        } else if (!isLeftHalf && playerPreferences.enableVolumeSwipeGesture) {
          drag.mode = 'volume';
        }
      }
    }

    if (drag.mode === 'seek') {
      const deltaMs = dx * (150 * playerPreferences.seekSensitivity + 40);
      const next = Math.max(0, Math.min(durationMs || 0, drag.startTimeMs + deltaMs));
      drag.seekTargetMs = next;
      const diffSec = Math.round((next - drag.startTimeMs) / 1000);
      const sign = diffSec >= 0 ? '+' : '';
      setGestureHud({
        type: 'seek',
        label: `${formatDuration(next)} (${sign}${diffSec}s)`,
      });
    } else if (drag.mode === 'brightness') {
      const delta = (-dy / 220) * (0.6 + playerPreferences.brightnessGestureSensitivity);
      const nextB = Math.max(0.25, Math.min(1.4, drag.startBrightness + delta));
      setBrightness(nextB);
      if (playerPreferences.rememberPlayerBrightness) {
        updatePlayerPreferences({ playerBrightness: nextB });
      }
      const pct = Math.round(((nextB - 0.25) / 1.15) * 100);
      setGestureHud({
        type: 'brightness',
        label: `${pct}%`,
        ratio: pct / 100,
      });
    } else if (drag.mode === 'volume') {
      const delta = (-dy / 220) * (0.6 + playerPreferences.volumeGestureSensitivity);
      const nextV = Math.max(0, Math.min(1, drag.startVolume + delta));
      setVolume(nextV);
      if (nextV > 0 && muted) setMuted(false);
      setGestureHud({
        type: 'volume',
        label: `${Math.round(nextV * 100)}%`,
        ratio: nextV,
      });
    }
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (longPressActive) {
      setLongPressActive(false);
      dragStateRef.current = null;
      return;
    }

    const drag = dragStateRef.current;
    dragStateRef.current = null;
    setGestureHud(null);

    if (drag && drag.mode === 'seek') {
      seekTo(drag.seekTargetMs);
      return;
    }
    if (drag && drag.mode !== 'none') {
      return;
    }

    const now = Date.now();
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const prevTap = lastTapRef.current;

    if (!isLocked && prevTap && now - prevTap.time < 280 && playerPreferences.doubleTapGesture !== DoubleTapGesture.NONE) {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      lastTapRef.current = null;

      const mode = playerPreferences.doubleTapGesture;
      if (mode === DoubleTapGesture.PLAY_PAUSE || (mode === DoubleTapGesture.BOTH && relX >= 0.35 && relX <= 0.65)) {
        togglePlayPause();
        setDoubleTapFeedback({ side: 'center', label: isPlaying ? 'Paused' : 'Playing' });
      } else if (relX < 0.5) {
        const inc = playerPreferences.seekIncrement;
        seekTo(currentTimeMs - inc * 1000);
        setDoubleTapFeedback({ side: 'left', label: `-${inc}s` });
      } else {
        const inc = playerPreferences.seekIncrement;
        seekTo(currentTimeMs + inc * 1000);
        setDoubleTapFeedback({ side: 'right', label: `+${inc}s` });
      }
      window.setTimeout(() => setDoubleTapFeedback(null), 650);
      return;
    }

    lastTapRef.current = { time: now, x: e.clientX };
    if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current);
    singleTapTimerRef.current = window.setTimeout(() => {
      setControlsVisible((v) => !v);
      lastTapRef.current = null;
    }, 220);
  };

  const handleLoadExternalSubtitle = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const cues = parseSubtitles(text);
    if (cues.length === 0) {
      showToast('No valid subtitle cues found in file');
    } else {
      const nextIndex = 100 + externalSubtitles.length;
      const newStream: SubtitleStreamInfo = {
        index: nextIndex,
        title: file.name,
        codecName: file.name.toLowerCase().endsWith('.vtt') ? 'WebVTT' : 'SubRip',
        cues,
      };
      setExternalSubtitles((prev) => [...prev, newStream]);
      setSelectedSubtitleIndex(nextIndex);
      showToast(`Loaded "${file.name}" (${cues.length} cues)`);
    }
    e.target.value = '';
  };

  if (!playerSession || !currentVideo) return null;

  const scaleClass =
    videoScale === VideoContentScale.CROP
      ? 'object-cover w-full h-full'
      : videoScale === VideoContentScale.STRETCH
        ? 'object-fill w-full h-full'
        : videoScale === VideoContentScale.HUNDRED_PERCENT
          ? 'object-none w-full h-full'
          : 'object-contain w-full h-full';

  const subtitleFontClass =
    playerPreferences.subtitleFont === SubtitleFont.SERIF
      ? 'font-serif'
      : playerPreferences.subtitleFont === SubtitleFont.MONOSPACE
        ? 'font-mono'
        : 'font-sans';

  const btnBgClass = playerPreferences.hidePlayerButtonsBackground
    ? 'hover:bg-white/15'
    : playerPreferences.useMaterialYouControls
      ? 'bg-[var(--np-surface-container-high)]/85 text-[var(--np-on-surface)] hover:bg-[var(--np-surface-container-highest)]'
      : 'bg-black/45 hover:bg-black/65 text-white';

  const title = getDisplayName(currentVideo.nameWithExtension);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 bg-black text-white select-none flex flex-col overflow-hidden"
    >
      <input
        ref={subInputRef}
        type="file"
        accept=".srt,.vtt,.txt"
        className="hidden"
        onChange={handleLoadExternalSubtitle}
      />

      <div
        className="relative flex-1 flex items-center justify-center overflow-hidden touch-none"
        style={{ filter: `brightness(${brightness})` }}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
      >
        {isDemoStream ? (
          <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-black">
            {currentVideo.thumbnailUrl ? (
              <img
                src={currentVideo.thumbnailUrl}
                alt={title}
                referrerPolicy="no-referrer"
                className={`${scaleClass} transition-transform duration-700 ease-out`}
                style={{
                  transform: isPlaying
                    ? `scale(${1.02 + ((currentTimeMs % 30000) / 30000) * 0.06})`
                    : 'scale(1.0)',
                }}
              />
            ) : (
              <Film className="w-20 h-20 text-white/30" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/45 pointer-events-none" />
          </div>
        ) : (
          <video
            ref={videoRef}
            src={currentVideo.uriString}
            className={scaleClass}
            playsInline
            onLoadedMetadata={(e) => {
              const dur = Math.round(e.currentTarget.duration * 1000);
              if (Number.isFinite(dur) && dur > 0) setDurationMs(dur);
            }}
            onTimeUpdate={(e) => {
              setCurrentTimeMs(Math.round(e.currentTarget.currentTime * 1000));
            }}
            onEnded={handleTrackCompleted}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />
        )}

        {activeCueText && (
          <div
            className="absolute left-4 right-4 flex justify-center pointer-events-none z-10"
            style={{
              bottom: `${(controlsVisible ? 128 : 36) + playerPreferences.subtitleOffsetY}px`,
            }}
          >
            <div
              className={`max-w-3xl text-center whitespace-pre-line px-3.5 py-1.5 rounded-lg leading-snug ${subtitleFontClass} ${
                playerPreferences.subtitleTextBold ? 'font-bold' : 'font-normal'
              } ${
                playerPreferences.subtitleBackground
                  ? 'bg-black/75 text-white'
                  : 'text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]'
              }`}
              style={{ fontSize: `${playerPreferences.subtitleTextSize}px` }}
            >
              {activeCueText}
            </div>
          </div>
        )}

        {gestureHud && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
            <div className="px-5 py-3.5 rounded-2xl bg-black/75 backdrop-blur-md flex flex-col items-center gap-2 min-w-[140px]">
              {gestureHud.type === 'brightness' && <Sun className="w-6 h-6 text-amber-300" />}
              {gestureHud.type === 'volume' && <Volume2 className="w-6 h-6 text-[var(--np-primary)]" />}
              <span className="text-base font-semibold font-mono-tabular">{gestureHud.label}</span>
              {gestureHud.ratio !== undefined && (
                <div className="w-28 h-1.5 rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full bg-white rounded-full"
                    style={{ width: `${Math.round(gestureHud.ratio * 100)}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {doubleTapFeedback && (
          <div
            className={`absolute inset-y-0 flex items-center pointer-events-none z-20 ${
              doubleTapFeedback.side === 'left'
                ? 'left-10'
                : doubleTapFeedback.side === 'right'
                  ? 'right-10'
                  : 'left-1/2 -translate-x-1/2'
            }`}
          >
            <div className="px-4 py-3 rounded-full bg-black/70 backdrop-blur-md flex items-center gap-2 text-sm font-semibold font-mono-tabular">
              {doubleTapFeedback.side === 'left' && <Rewind className="w-5 h-5" />}
              {doubleTapFeedback.side === 'right' && <FastForward className="w-5 h-5" />}
              <span>{doubleTapFeedback.label}</span>
            </div>
          </div>
        )}

        {longPressActive && (
          <div className="absolute top-20 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full bg-black/75 backdrop-blur-md flex items-center gap-1.5 text-sm font-semibold font-mono-tabular">
            <FastForward className="w-4 h-4 text-[var(--np-primary)]" />
            <span>{playerPreferences.longPressControlsSpeed.toFixed(1)}× Speed</span>
          </div>
        )}
      </div>

      {resumePromptMs !== null && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[var(--np-surface-container-high)] text-[var(--np-on-surface)] shadow-2xl border border-[var(--np-outline-variant)]/40">
          <span className="text-sm font-medium">
            Resume from <span className="font-mono-tabular font-semibold">{formatDuration(resumePromptMs)}</span>?
          </span>
          <button
            type="button"
            onClick={() => {
              seekTo(resumePromptMs);
              setResumePromptMs(null);
            }}
            className="px-3 py-1 rounded-full bg-[var(--np-primary)] text-[var(--np-on-primary)] text-xs font-semibold"
          >
            Resume
          </button>
          <button
            type="button"
            onClick={() => {
              seekTo(0);
              setResumePromptMs(null);
            }}
            className="px-3 py-1 rounded-full bg-[var(--np-surface-container)] text-xs font-medium"
          >
            Start Over
          </button>
        </div>
      )}

      {isLocked && controlsVisible && (
        <div className="absolute left-6 top-1/2 -translate-y-1/2 z-30">
          <button
            type="button"
            onClick={() => setIsLocked(false)}
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${btnBgClass}`}
            aria-label="Unlock player controls"
          >
            <LockOpen className="w-5 h-5" />
          </button>
        </div>
      )}

      {!isLocked && controlsVisible && (
        <>
          <header className="absolute top-0 inset-x-0 z-20 flex items-center justify-between gap-2 px-3 sm:px-6 pt-3 pb-8 bg-gradient-to-b from-black/80 via-black/40 to-transparent">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={handleClose}
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${btnBgClass}`}
                aria-label="Close player"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-semibold truncate">{title}</h2>
                {currentChapter && (
                  <p className="text-xs text-white/75 truncate">{currentChapter.title}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveSheet('DECODER')}
                className={`px-2.5 h-9 rounded-full text-xs font-semibold font-mono-tabular ${btnBgClass}`}
                title="Decoder Mode"
              >
                {decoderMode === DecoderMode.AUTO ? 'AUTO' : decoderMode === DecoderMode.HARDWARE ? 'HW' : 'SW'}
              </button>

              {currentVideo.chapters && currentVideo.chapters.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveSheet('CHAPTERS')}
                  className={`w-10 h-10 rounded-full flex items-center justify-center ${btnBgClass}`}
                  aria-label="Chapters"
                >
                  <Bookmark className="w-5 h-5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveSheet('AUDIO')}
                className={`w-10 h-10 rounded-full flex items-center justify-center ${btnBgClass}`}
                aria-label="Audio tracks"
              >
                <AudioLines className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => setActiveSheet('SUBTITLE')}
                className={`w-10 h-10 rounded-full flex items-center justify-center ${btnBgClass}`}
                aria-label="Subtitles"
              >
                <Subtitles className="w-5 h-5" />
              </button>

              {!isDemoStream && (
                <button
                  type="button"
                  onClick={handlePiP}
                  className={`hidden sm:flex w-10 h-10 rounded-full items-center justify-center ${btnBgClass}`}
                  aria-label="Picture in picture"
                >
                  <PictureInPicture2 className="w-5 h-5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveSheet('MORE')}
                className={`w-10 h-10 rounded-full flex items-center justify-center ${btnBgClass}`}
                aria-label="More options"
              >
                <MoreVertical className="w-5 h-5" />
              </button>
            </div>
          </header>

          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-20 flex items-center justify-center gap-6 sm:gap-10 pointer-events-none">
            <button
              type="button"
              disabled={playerSession.currentIndex === 0}
              onClick={() => {
                persistProgress(false);
                setPlayerIndex(playerSession.currentIndex - 1);
              }}
              className={`pointer-events-auto w-12 h-12 rounded-full flex items-center justify-center disabled:opacity-30 ${btnBgClass}`}
              aria-label="Previous video"
            >
              <SkipBack className="w-6 h-6" />
            </button>

            <button
              type="button"
              onClick={togglePlayPause}
              className="pointer-events-auto w-16 h-16 rounded-full bg-[var(--np-primary-container)] text-[var(--np-on-primary-container)] flex items-center justify-center shadow-xl hover:scale-105 transition-transform"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current ml-0.5" />}
            </button>

            <button
              type="button"
              disabled={playerSession.currentIndex >= playerSession.queue.length - 1}
              onClick={() => {
                persistProgress(false);
                setPlayerIndex(playerSession.currentIndex + 1);
              }}
              className={`pointer-events-auto w-12 h-12 rounded-full flex items-center justify-center disabled:opacity-30 ${btnBgClass}`}
              aria-label="Next video"
            >
              <SkipForward className="w-6 h-6" />
            </button>
          </div>

          <footer className="absolute bottom-0 inset-x-0 z-20 px-3 sm:px-6 pb-4 pt-10 bg-gradient-to-t from-black/85 via-black/45 to-transparent space-y-2.5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  updatePlayerPreferences({ showRemainingTime: !playerPreferences.showRemainingTime })
                }
                className="text-xs font-mono-tabular text-white/90 min-w-[54px] text-left"
              >
                {playerPreferences.showRemainingTime && durationMs > 0
                  ? `-${formatDuration(Math.max(0, durationMs - currentTimeMs))}`
                  : formatDuration(currentTimeMs)}
              </button>

              <div className="relative flex-1 flex items-center">
                <input
                  type="range"
                  min={0}
                  max={durationMs || 100}
                  step={250}
                  value={currentTimeMs}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  className="w-full h-1.5 accent-[var(--np-primary)] cursor-pointer relative z-10"
                  aria-label="Seek timeline"
                />
                {durationMs > 0 &&
                  currentVideo.chapters?.map((ch) => (
                    <div
                      key={ch.startTimeMs}
                      className="absolute top-1/2 -translate-y-1/2 w-1 h-2.5 bg-white/80 rounded-full pointer-events-none"
                      style={{ left: `${Math.min(99, (ch.startTimeMs / durationMs) * 100)}%` }}
                    />
                  ))}
              </div>

              <span className="text-xs font-mono-tabular text-white/75 min-w-[54px] text-right">
                {formatDuration(durationMs)}
              </span>
            </div>

            <div
              className={`flex items-center justify-between gap-2 ${
                playerPreferences.controlButtonsPosition === ControlButtonsPosition.RIGHT
                  ? 'flex-row-reverse'
                  : ''
              }`}
            >
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsLocked(true)}
                  className={`w-9 h-9 rounded-full flex items-center justify-center ${btnBgClass}`}
                  aria-label="Lock controls"
                >
                  <Lock className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className={`w-9 h-9 rounded-full flex items-center justify-center ${btnBgClass}`}
                  aria-label={muted ? 'Unmute' : 'Mute'}
                >
                  {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSheet('SPEED')}
                  className={`px-2.5 h-9 rounded-full text-xs font-semibold font-mono-tabular flex items-center gap-1 ${btnBgClass}`}
                  aria-label="Playback speed"
                >
                  <Gauge className="w-3.5 h-3.5" />
                  <span>{speed.toFixed(2).replace(/\.00$/, '')}×</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const order = [LoopMode.OFF, LoopMode.ONE, LoopMode.ALL];
                    const next = order[(order.indexOf(loopMode) + 1) % order.length];
                    setLoopMode(next);
                    showToast(`Loop: ${next}`);
                  }}
                  className={`w-9 h-9 rounded-full flex items-center justify-center ${
                    loopMode !== LoopMode.OFF ? 'bg-[var(--np-primary)] text-[var(--np-on-primary)]' : btnBgClass
                  }`}
                  aria-label="Loop mode"
                >
                  {loopMode === LoopMode.ONE ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
                </button>

                {playerSession.queue.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setShuffled((s) => !s)}
                      className={`w-9 h-9 rounded-full flex items-center justify-center ${
                        shuffled ? 'bg-[var(--np-primary)] text-[var(--np-on-primary)]' : btnBgClass
                      }`}
                      aria-label="Shuffle queue"
                    >
                      <Shuffle className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSheet('QUEUE')}
                      className={`w-9 h-9 rounded-full flex items-center justify-center ${btnBgClass}`}
                      aria-label="Queue"
                    >
                      <ListVideo className="w-4 h-4" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setActiveSheet('SCALE')}
                  className={`w-9 h-9 rounded-full flex items-center justify-center ${btnBgClass}`}
                  aria-label="Video scale"
                >
                  <Scaling className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className={`w-9 h-9 rounded-full flex items-center justify-center ${btnBgClass}`}
                  aria-label="Toggle fullscreen"
                >
                  {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </footer>
        </>
      )}

      <NextDialog
        open={activeSheet === 'AUDIO'}
        onClose={() => setActiveSheet(null)}
        title="Audio Track"
      >
        <div className="space-y-1 pb-3">
          {currentVideo.audioStreams.length === 0 ? (
            <p className="text-sm text-[var(--np-on-surface-variant)] py-3">
              Default stream audio active.
            </p>
          ) : (
            currentVideo.audioStreams.map((track) => {
              const active = track.index === selectedAudioIndex;
              return (
                <button
                  key={track.index}
                  type="button"
                  onClick={() => {
                    setSelectedAudioIndex(track.index);
                    setActiveSheet(null);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-left ${
                    active
                      ? 'bg-[var(--np-primary-container)] text-[var(--np-on-primary-container)]'
                      : 'hover:bg-[var(--np-surface-container)]'
                  }`}
                >
                  <div>
                    <div className="text-sm font-medium">
                      {track.title || `Track #${track.index}`}
                    </div>
                    <div className="text-xs opacity-75 font-mono-tabular">
                      {track.codecName} · {track.channelCount}ch ·{' '}
                      {Math.round(track.bitrate / 1000)} kbps
                    </div>
                  </div>
                  {active && <Check className="w-4 h-4" />}
                </button>
              );
            })
          )}
        </div>
      </NextDialog>

      <NextDialog
        open={activeSheet === 'SUBTITLE'}
        onClose={() => setActiveSheet(null)}
        title="Subtitles"
      >
        <div className="space-y-3 pb-3">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                setSelectedSubtitleIndex(null);
                setActiveSheet(null);
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium ${
                selectedSubtitleIndex === null
                  ? 'bg-[var(--np-primary-container)] text-[var(--np-on-primary-container)]'
                  : 'hover:bg-[var(--np-surface-container)]'
              }`}
            >
              <span>Off</span>
              {selectedSubtitleIndex === null && <Check className="w-4 h-4" />}
            </button>

            {allSubtitleStreams.map((sub) => {
              const active = sub.index === selectedSubtitleIndex;
              return (
                <button
                  key={sub.index}
                  type="button"
                  onClick={() => {
                    setSelectedSubtitleIndex(sub.index);
                    setActiveSheet(null);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-left ${
                    active
                      ? 'bg-[var(--np-primary-container)] text-[var(--np-on-primary-container)]'
                      : 'hover:bg-[var(--np-surface-container)]'
                  }`}
                >
                  <div>
                    <div className="text-sm font-medium">{sub.title || `Subtitle #${sub.index}`}</div>
                    <div className="text-xs opacity-75">{sub.codecName}</div>
                  </div>
                  {active && <Check className="w-4 h-4" />}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => subInputRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[var(--np-secondary-container)] text-[var(--np-on-secondary-container)] text-sm font-medium"
          >
            <Upload className="w-4 h-4" />
            <span>Load External Subtitle (.srt / .vtt)</span>
          </button>

          <div className="pt-2 border-t border-[var(--np-outline-variant)]/40 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--np-on-surface-variant)]">Subtitle Delay</span>
              <span className="font-mono-tabular font-semibold">
                {(subtitleDelayMs / 1000).toFixed(1)}s
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSubtitleDelayMs((d) => d - 500)}
                className="flex-1 py-1.5 rounded-lg bg-[var(--np-surface-container)] text-xs font-mono-tabular"
              >
                -0.5s
              </button>
              <button
                type="button"
                onClick={() => setSubtitleDelayMs(0)}
                className="px-3 py-1.5 rounded-lg bg-[var(--np-surface-container)] text-xs flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={() => setSubtitleDelayMs((d) => d + 500)}
                className="flex-1 py-1.5 rounded-lg bg-[var(--np-surface-container)] text-xs font-mono-tabular"
              >
                +0.5s
              </button>
            </div>
          </div>
        </div>
      </NextDialog>

      <NextDialog
        open={activeSheet === 'SPEED'}
        onClose={() => setActiveSheet(null)}
        title="Playback Speed"
      >
        <div className="grid grid-cols-3 gap-2 pb-3">
          {SPEED_PRESETS.map((preset) => {
            const active = Math.abs(speed - preset) < 0.01;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setSpeed(preset);
                  setActiveSheet(null);
                }}
                className={`py-2.5 rounded-xl text-sm font-mono-tabular font-medium ${
                  active
                    ? 'bg-[var(--np-primary)] text-[var(--np-on-primary)]'
                    : 'bg-[var(--np-surface-container)] hover:bg-[var(--np-surface-container-highest)]'
                }`}
              >
                {preset}×
              </button>
            );
          })}
        </div>
      </NextDialog>

      <NextDialog
        open={activeSheet === 'SCALE'}
        onClose={() => setActiveSheet(null)}
        title="Video Zoom & Scale"
      >
        <div className="space-y-1 pb-3">
          {Object.values(VideoContentScale).map((scaleVal) => {
            const active = videoScale === scaleVal;
            return (
              <button
                key={scaleVal}
                type="button"
                onClick={() => {
                  setVideoScale(scaleVal);
                  setActiveSheet(null);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium ${
                  active
                    ? 'bg-[var(--np-primary-container)] text-[var(--np-on-primary-container)]'
                    : 'hover:bg-[var(--np-surface-container)]'
                }`}
              >
                <span>{SCALE_LABELS[scaleVal]}</span>
                {active && <Check className="w-4 h-4" />}
              </button>
            );
          })}
        </div>
      </NextDialog>

      <NextDialog
        open={activeSheet === 'CHAPTERS'}
        onClose={() => setActiveSheet(null)}
        title="Chapters"
      >
        <div className="space-y-1 pb-3">
          {currentVideo.chapters?.map((ch) => {
            const isActive = currentChapter?.startTimeMs === ch.startTimeMs;
            return (
              <button
                key={ch.startTimeMs}
                type="button"
                onClick={() => {
                  seekTo(ch.startTimeMs);
                  setActiveSheet(null);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-left ${
                  isActive
                    ? 'bg-[var(--np-primary-container)] text-[var(--np-on-primary-container)]'
                    : 'hover:bg-[var(--np-surface-container)]'
                }`}
              >
                <span className="text-sm font-medium truncate">{ch.title}</span>
                <span className="text-xs font-mono-tabular opacity-80">
                  {formatDuration(ch.startTimeMs)}
                </span>
              </button>
            );
          })}
        </div>
      </NextDialog>

      <NextDialog
        open={activeSheet === 'QUEUE'}
        onClose={() => setActiveSheet(null)}
        title={`Playback Queue (${playerSession.queue.length})`}
      >
        <div className="space-y-1 pb-3">
          {playerSession.queue.map((item, idx) => {
            const active = idx === playerSession.currentIndex;
            return (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                onClick={() => {
                  persistProgress(false);
                  setPlayerIndex(idx);
                  setActiveSheet(null);
                }}
                className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl text-left ${
                  active
                    ? 'bg-[var(--np-primary-container)] text-[var(--np-on-primary-container)]'
                    : 'hover:bg-[var(--np-surface-container)]'
                }`}
              >
                <span className="text-sm font-medium truncate">
                  {idx + 1}. {getDisplayName(item.nameWithExtension)}
                </span>
                {item.duration > 0 && (
                  <span className="text-xs font-mono-tabular shrink-0">
                    {formatDuration(item.duration)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </NextDialog>

      <NextDialog
        open={activeSheet === 'DECODER'}
        onClose={() => setActiveSheet(null)}
        title="Decoder Mode"
      >
        <div className="space-y-1 pb-3">
          {[
            { value: DecoderMode.AUTO, label: 'Auto (Recommended)' },
            { value: DecoderMode.HARDWARE, label: 'Hardware Accelerated' },
            { value: DecoderMode.SOFTWARE, label: 'Software Fallback' },
          ].map((opt) => {
            const active = decoderMode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setDecoderMode(opt.value);
                  setActiveSheet(null);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium ${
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
        open={activeSheet === 'MORE'}
        onClose={() => setActiveSheet(null)}
        title="Player Options"
      >
        <div className="space-y-1 pb-3">
          <button
            type="button"
            onClick={() => {
              setActiveSheet(null);
              setShowMediaInfo(true);
            }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-[var(--np-surface-container)] text-sm font-medium"
          >
            <Info className="w-4 h-4" />
            <span>Media Info</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSheet('SPEED')}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-[var(--np-surface-container)] text-sm font-medium"
          >
            <Gauge className="w-4 h-4" />
            <span>Playback Speed ({speed}×)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSheet('SCALE')}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-[var(--np-surface-container)] text-sm font-medium"
          >
            <Scaling className="w-4 h-4" />
            <span>Video Scale ({SCALE_LABELS[videoScale]})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSheet('QUEUE')}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-[var(--np-surface-container)] text-sm font-medium"
          >
            <ListVideo className="w-4 h-4" />
            <span>View Queue ({playerSession.queue.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveSheet(null);
              handleClose();
            }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-[var(--np-surface-container)] text-sm font-medium text-[var(--np-error)]"
          >
            <X className="w-4 h-4" />
            <span>Close Player</span>
          </button>
        </div>
      </NextDialog>

      <MediaInfoDialog
        video={showMediaInfo ? currentVideo : null}
        onClose={() => setShowMediaInfo(false)}
      />
    </div>
  );
};
