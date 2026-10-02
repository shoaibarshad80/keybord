'use client';

import { useState } from 'react';
import {
  Settings as SettingsIcon,
  Volume2,
  Keyboard as KeyboardIcon,
  Palette,
  Accessibility,
  Database,
  Bell,
  Trash2,
  Info,
  AudioLines,
  Play,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import type { Settings } from '@/lib/typing/types';
import { playSound, SOUND_PROFILES } from '@/lib/typing/sound';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Settings — every option is fully functional and persisted           */
/* ------------------------------------------------------------------ */

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-base font-bold tracking-tight">{title}</h2>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function SettingRow({
  label,
  hint,
  children,
  htmlFor,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={htmlFor} className="text-sm font-medium">
          {label}
        </label>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const settings = useAppStore((s) => s.data.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const resetProgress = useAppStore((s) => s.resetProgress);
  const [confirmReset, setConfirmReset] = useState(false);

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    updateSettings({ [key]: value } as Partial<Settings>);
    if (key === 'soundEnabled' && value === true) playSound('click', true, settings.volume);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-6">
      <header className="mb-4">
        <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight sm:text-2xl">
          <SettingsIcon className="h-5.5 w-5.5 text-primary" /> Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Personalize your typing experience. Everything is saved automatically on this device.
        </p>
      </header>

      <div className="space-y-4">
        {/* General */}
        <Section icon={Bell} title="General" description="Test flow and on-screen feedback">
          <SettingRow label="Countdown" hint="Show a 3-2-1 countdown before each test" htmlFor="set-countdown">
            <Switch id="set-countdown" checked={settings.countdown} onCheckedChange={(v) => set('countdown', v)} />
          </SettingRow>
          <SettingRow label="Auto-focus typing box" hint="Focus the input as soon as a test opens" htmlFor="set-autofocus">
            <Switch id="set-autofocus" checked={settings.autoFocus} onCheckedChange={(v) => set('autoFocus', v)} />
          </SettingRow>
          <SettingRow label="Show live statistics" hint="Display WPM, accuracy and the live speed graph while typing" htmlFor="set-livestats">
            <Switch id="set-livestats" checked={settings.liveStats} onCheckedChange={(v) => set('liveStats', v)} />
          </SettingRow>
        </Section>

        {/* Appearance */}
        <Section icon={Palette} title="Appearance" description="Theme and text presentation">
          <SettingRow label="Theme" hint="Light is the default — dark mode is fully supported">
            <div className="flex rounded-lg border border-border bg-secondary p-0.5" role="radiogroup" aria-label="Theme">
              {(
                [
                  { value: 'light', label: 'Light', icon: null },
                  { value: 'dark', label: 'Dark', icon: null },
                  { value: 'system', label: 'System', icon: null },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={settings.theme === opt.value}
                  onClick={() => set('theme', opt.value)}
                  className={cn(
                    'rounded-md px-3 py-1 text-xs font-semibold transition-colors',
                    settings.theme === opt.value
                      ? 'bg-card text-primary shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </SettingRow>
          <SettingRow label="Typing font" hint="Font family used for the target text">
            <Select value={settings.fontFamily} onValueChange={(v) => set('fontFamily', v as Settings['fontFamily'])}>
              <SelectTrigger className="w-40" aria-label="Font family">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mono">Monospace</SelectItem>
                <SelectItem value="sans">Sans-serif</SelectItem>
                <SelectItem value="serif">Serif</SelectItem>
              </SelectContent>
            </Select>
          </SettingRow>
          <SettingRow label="Font size" hint="Size of the typing text">
            <Select value={settings.fontSize} onValueChange={(v) => set('fontSize', v as Settings['fontSize'])}>
              <SelectTrigger className="w-40" aria-label="Font size">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sm">Small</SelectItem>
                <SelectItem value="md">Medium</SelectItem>
                <SelectItem value="lg">Large</SelectItem>
              </SelectContent>
            </Select>
          </SettingRow>
          <SettingRow label="Spacing" hint="Line density of the typing text">
            <Select value={settings.spacing} onValueChange={(v) => set('spacing', v as Settings['spacing'])}>
              <SelectTrigger className="w-40" aria-label="Spacing">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="compact">Compact</SelectItem>
                <SelectItem value="comfortable">Comfortable</SelectItem>
              </SelectContent>
            </Select>
          </SettingRow>
        </Section>

        {/* Sound */}
        <Section icon={Volume2} title="Sound" description="Rich keystroke feedback via Web Audio — pick your style">
          <SettingRow label="Sound enabled" hint="Master switch for all sounds" htmlFor="set-sound">
            <Switch id="set-sound" checked={settings.soundEnabled} onCheckedChange={(v) => set('soundEnabled', v)} />
          </SettingRow>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Volume</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{Math.round(settings.volume * 100)}%</p>
            </div>
            <Slider
              className="w-44"
              value={[Math.round(settings.volume * 100)]}
              min={0}
              max={100}
              step={5}
              onValueChange={(v) => updateSettings({ volume: (v[0] ?? 50) / 100 })}
              aria-label="Sound volume"
            />
          </div>
          <SettingRow label="Correct key sound" hint="Keystroke on every correct key" htmlFor="set-correctsound">
            <Switch id="set-correctsound" checked={settings.correctSound} onCheckedChange={(v) => set('correctSound', v)} />
          </SettingRow>
          <SettingRow label="Error key sound" hint="Distinct tone on mistakes" htmlFor="set-errorsound">
            <Switch id="set-errorsound" checked={settings.errorSound} onCheckedChange={(v) => set('errorSound', v)} />
          </SettingRow>

          {/* sound style picker with live previews */}
          <div className="rounded-xl border border-border bg-secondary/40 p-3">
            <p className="mb-2 text-sm font-medium">Sound style</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {SOUND_PROFILES.map((p) => {
                const active = settings.soundProfile === p.value;
                return (
                  <div
                    key={p.value}
                    className={cn(
                      'flex items-center gap-2 rounded-lg border p-2.5 transition-colors',
                      active ? 'border-primary/50 bg-primary/5' : 'border-border bg-card'
                    )}
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        updateSettings({ soundProfile: p.value });
                        playSound('correct', true, settings.volume, p.value);
                        window.setTimeout(() => playSound('space', true, settings.volume, p.value), 110);
                        window.setTimeout(() => playSound('complete', true, settings.volume, p.value), 240);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <span
                        className={cn(
                          'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                          active ? 'bg-gradient-to-br from-primary to-violet-500 text-white shadow-sm' : 'bg-secondary text-muted-foreground'
                        )}
                      >
                        <AudioLines className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className={cn('block text-[13px] font-bold', active && 'text-primary')}>{p.label}</span>
                        <span className="block truncate text-[11px] leading-tight text-muted-foreground">{p.hint}</span>
                      </span>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 shrink-0 text-muted-foreground hover:text-primary"
                      aria-label={`Preview ${p.label} sound`}
                      onClick={() => {
                        playSound('correct', true, settings.volume, p.value);
                        window.setTimeout(() => playSound('space', true, settings.volume, p.value), 110);
                      }}
                    >
                      <Play className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        </Section>

        {/* Typing */}
        <Section icon={KeyboardIcon} title="Typing" description="Input behavior and text rendering">
          <SettingRow label="Show keyboard visualizer" hint="Virtual keyboard below the typing area" htmlFor="set-keyboard">
            <Switch id="set-keyboard" checked={settings.showKeyboard} onCheckedChange={(v) => set('showKeyboard', v)} />
          </SettingRow>
          <SettingRow label="Show error messages" hint="Inline “Check this word” hints while typing" htmlFor="set-errmsg">
            <Switch id="set-errmsg" checked={settings.showErrorMessage} onCheckedChange={(v) => set('showErrorMessage', v)} />
          </SettingRow>
          <SettingRow label="Character highlighting" hint="How mistakes are marked in the text">
            <Select value={settings.charHighlight} onValueChange={(v) => set('charHighlight', v as Settings['charHighlight'])}>
              <SelectTrigger className="w-40" aria-label="Character highlighting">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="underline">Underline</SelectItem>
                <SelectItem value="box">Box</SelectItem>
                <SelectItem value="bg">Background</SelectItem>
              </SelectContent>
            </Select>
          </SettingRow>
          <SettingRow label="Caret style" hint="Appearance of the current-position caret">
            <Select value={settings.caretStyle} onValueChange={(v) => set('caretStyle', v as Settings['caretStyle'])}>
              <SelectTrigger className="w-40" aria-label="Caret style">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="line">Line</SelectItem>
                <SelectItem value="block">Block</SelectItem>
                <SelectItem value="underline">Underline</SelectItem>
              </SelectContent>
            </Select>
          </SettingRow>
        </Section>

        {/* Accessibility */}
        <Section icon={Accessibility} title="Accessibility" description="Comfort and readability options">
          <SettingRow label="High contrast" hint="Stronger colors and text contrast" htmlFor="set-hc">
            <Switch id="set-hc" checked={settings.highContrast} onCheckedChange={(v) => set('highContrast', v)} />
          </SettingRow>
          <SettingRow label="Reduced motion" hint="Minimize animations across the app" htmlFor="set-rm">
            <Switch id="set-rm" checked={settings.reducedMotion} onCheckedChange={(v) => set('reducedMotion', v)} />
          </SettingRow>
          <SettingRow label="Large text" hint="Increase the base font size app-wide" htmlFor="set-lt">
            <Switch id="set-lt" checked={settings.largeText} onCheckedChange={(v) => set('largeText', v)} />
          </SettingRow>
        </Section>

        {/* Data */}
        <Section icon={Database} title="Data" description="All data lives in your browser's LocalStorage">
          <SettingRow label="Reset progress" hint="Clears history, levels, achievements and streaks (settings are kept)">
            <Button variant="destructive" size="sm" className="gap-1.5" onClick={() => setConfirmReset(true)}>
              <Trash2 className="h-3.5 w-3.5" /> Reset
            </Button>
          </SettingRow>
          <div className="rounded-xl bg-secondary/60 p-4 text-xs leading-relaxed text-muted-foreground">
            <p className="mb-1 flex items-center gap-1.5 font-semibold text-foreground">
              <Info className="h-3.5 w-3.5" /> Privacy
            </p>
            TypeMaster stores everything locally on this device — no accounts, no servers, no tracking. Clearing your
            browser data removes all progress permanently.
          </div>
        </Section>
      </div>

      <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset all progress?</DialogTitle>
            <DialogDescription>
              This permanently deletes your history, level progress, best scores, achievements, streak and mistake
              statistics. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmReset(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                resetProgress();
                setConfirmReset(false);
              }}
            >
              Yes, reset everything
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
