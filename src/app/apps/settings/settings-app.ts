import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { WebOSCore } from '../../webos-core';
import { AmbientSettings } from './ambient-settings';
import { AppleCalendarSettings } from './apple-calendar-settings';
import { BackupSettings } from './backup-settings';
import { ClipboardSettings } from './clipboard-settings';
import { DeveloperToolsSettings } from './developer-tools-settings';
import { GitHubSettings } from './github-settings';
import { LanguageSettings } from './language-settings';
import { ProfileSettings } from './profile-settings';
import { SystemSettings } from './system-settings';
import { WallpaperSettings } from './wallpaper-settings';
import { WeatherSettings } from './weather-settings';

/** The Settings App: one place to configure webOS, one section per topic. GitHub's only while developer tools are shown. */
@Component({
  selector: 'webos-settings-app',
  imports: [
    LanguageSettings,
    ProfileSettings,
    WallpaperSettings,
    AmbientSettings,
    WeatherSettings,
    AppleCalendarSettings,
    ClipboardSettings,
    DeveloperToolsSettings,
    GitHubSettings,
    SystemSettings,
    BackupSettings,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <webos-language-settings />
    <webos-profile-settings />
    <webos-wallpaper-settings />
    <webos-ambient-settings />
    <webos-weather-settings />
    <webos-apple-calendar-settings />
    <webos-clipboard-settings />
    <webos-developer-tools-settings />
    @if (developerTools()) {
      <webos-github-settings />
    }
    <webos-system-settings />
    <webos-backup-settings />
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 2.25rem;
      padding: 1.5rem 1.75rem 2rem;
    }
  `,
})
export class SettingsApp {
  protected readonly webos = inject(WebOSCore);
  protected readonly developerTools = this.webos.read((core) => core.developerTools.shown());
}
