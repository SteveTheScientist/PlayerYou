import React from 'react';
import { useApp } from '../store/AppContext';
import { SettingsSection } from '../types/models';
import {
  ArrowLeft,
  ChevronRight,
  FolderCog,
  Hand,
  Info,
  Palette,
  PlayCircle,
  Sliders,
  Subtitles,
  Volume2,
} from 'lucide-react';

const SETTINGS_ITEMS: Array<{
  section: SettingsSection;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
}> = [
  {
    section: 'APPEARANCE',
    title: 'Appearance',
    subtitle: 'Theme, pure black dark mode, and visual accents',
    icon: <Palette className="w-5 h-5" />,
  },
  {
    section: 'MEDIA_LIBRARY',
    title: 'Media Library',
    subtitle: 'Folder exclusions, watch history, and display badges',
    icon: <FolderCog className="w-5 h-5" />,
  },
  {
    section: 'PLAYER',
    title: 'Player',
    subtitle: 'Resume behavior, speed, orientation, loop, and PiP',
    icon: <PlayCircle className="w-5 h-5" />,
  },
  {
    section: 'GESTURES',
    title: 'Gestures',
    subtitle: 'Swipe brightness/volume, seek sensitivity, double-tap, long press',
    icon: <Hand className="w-5 h-5" />,
  },
  {
    section: 'AUDIO',
    title: 'Audio',
    subtitle: 'Preferred language, focus, headset disconnect, volume boost',
    icon: <Volume2 className="w-5 h-5" />,
  },
  {
    section: 'SUBTITLE',
    title: 'Subtitle',
    subtitle: 'Language, font, text size, background, and vertical offset',
    icon: <Subtitles className="w-5 h-5" />,
  },
  {
    section: 'GENERAL',
    title: 'General',
    subtitle: 'Export backup JSON, restore settings, and reset preferences',
    icon: <Sliders className="w-5 h-5" />,
  },
  {
    section: 'ABOUT',
    title: 'About',
    subtitle: 'Version info, privacy details, and open-source libraries',
    icon: <Info className="w-5 h-5" />,
  },
];

export const SettingsScreen: React.FC = () => {
  const { openSettingsSection, popRoute } = useApp();

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center gap-2 px-3 sm:px-6 h-16 bg-[var(--np-surface-container)] shrink-0">
        <button
          type="button"
          onClick={popRoute}
          className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[var(--np-surface-container-highest)] flex items-center justify-center"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg sm:text-xl font-bold tracking-tight">Settings</h1>
      </header>

      <div className="flex-1 overflow-y-auto rounded-t-3xl bg-[var(--np-bg)] px-3 sm:px-6 py-4 pb-16">
        <div className="max-w-3xl mx-auto flex flex-col gap-0.5">
          {SETTINGS_ITEMS.map((item, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === SETTINGS_ITEMS.length - 1;
            const radiusClass = `${isFirst ? 'rounded-t-2xl' : 'rounded-t-md'} ${
              isLast ? 'rounded-b-2xl' : 'rounded-b-md'
            }`;

            return (
              <button
                key={item.section}
                type="button"
                onClick={() => openSettingsSection(item.section)}
                className={`w-full flex items-center justify-between gap-4 px-4 py-3.5 ${radiusClass} bg-[var(--np-surface-container-low)] hover:bg-[var(--np-surface-container)] transition-colors text-left`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[var(--np-surface-container-high)] text-[var(--np-primary)] flex items-center justify-center shrink-0">
                    {item.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm sm:text-base font-medium">{item.title}</div>
                    <div className="text-xs text-[var(--np-on-surface-variant)] truncate mt-0.5">
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[var(--np-on-surface-variant)] shrink-0" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
