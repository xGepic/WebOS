import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject } from '@angular/core';
import { localized } from '../i18n';
import { WebOSCore } from '../webos-core';
import { WindowState } from '../window/window-state';

/**
 * The Countdown Widget: the days to go until each Countdown, soonest first,
 * then the days since those that count up, the most recent first. The first
 * one is shown large; a Countdown that was ahead leaves once its day has passed.
 * Clicking it opens the Countdowns App, which springs out of this Widget, to
 * add, change and delete them.
 */
@Component({
  selector: 'webos-countdown-widget',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'material' },
  template: `
    <h2 class="title-bar">{{ webos.widgetName('countdown') }}</h2>
    @if (shownCountdowns(); as countdowns) {
      @if (countdowns.length) {
        <!-- A click anywhere opens the Countdowns App; the list stays scrollable above the control. -->
        <button type="button" class="widget-open" [attr.aria-label]="t().edit" (click)="window.open('countdowns')"></button>
        <ol class="widget-open-above" (click)="window.open('countdowns')">
          @for (countdown of countdowns; track countdown.id; let first = $first) {
            <li [class.first]="first" [class.counts-up]="countdown.countsUp">
              <span class="days" [attr.aria-hidden]="true">
                @if (countdown.days === 0) {
                  {{ t().today }}
                } @else {
                  <span class="number">{{ countdown.days }}</span>
                  <span class="unit">{{ t().unit(countdown.days, countdown.countsUp) }}</span>
                }
              </span>
              <span class="what">
                <span class="title">{{ countdown.title }}</span>
                <span class="date">{{ countdown.label }}</span>
              </span>
              <span class="visually-hidden">{{ countdown.relative }}</span>
            </li>
          }
        </ol>
      } @else {
        <div class="widget-empty">
          <p>{{ t().empty }}</p>
          <button type="button" class="button" (click)="window.open('countdowns')">{{ t().add }}</button>
        </div>
      }
    }
  `,
  styleUrl: './countdown-widget.css',
})
export class CountdownWidget {
  protected readonly webos = inject(WebOSCore);
  protected readonly shownCountdowns = this.webos.read((core) => core.countdowns.shown());
  protected readonly window = inject(WindowState);
  protected readonly t = localized({
    en: {
      edit: 'Edit Countdowns',
      today: 'Today',
      unit: (days: number, countsUp: boolean) => `${days === 1 ? 'day' : 'days'}${countsUp ? ' ago' : ''}`,
      empty: 'Count down to a race, a release or a holiday.',
      add: 'Add a Countdown',
    },
    de: {
      edit: 'Countdowns bearbeiten',
      today: 'Heute',
      unit: (days, countsUp) => `${days === 1 ? 'Tag' : 'Tage'}${countsUp ? ' her' : ''}`,
      empty: 'Zähle die Tage bis zu einem Rennen, einem Urlaub oder einem Fest.',
      add: 'Countdown hinzufügen',
    },
  });

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    this.window.registerOrigin('countdowns', element);
    inject(DestroyRef).onDestroy(() => this.window.unregisterOrigin('countdowns', element));
  }
}
