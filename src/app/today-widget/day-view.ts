import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { CalendarDayView, ComingUp } from '../../core';
import { localized } from '../i18n';

/**
 * The Day View, the body of the Today Widget: one day in full. Its holiday or
 * bridge day, its Countdowns and the shown Apple Calendar events (all-day first, then by time),
 * and under them Coming Up: the first Event after today, and how many days away
 * it is, the same whichever day is shown.
 *
 * ‹ and › (or ← and →) step through days; on another day, ‹ Today (or Esc)
 * goes back to today. The list scrolls when the day is full.
 */
@Component({
  selector: 'webos-day-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'group',
    '[attr.aria-label]': 'day().weekday + ", " + day().label',
    '(keydown)': 'onKey($event)',
  },
  template: `
    @let today = day();
    <div class="top">
      @if (!isToday()) {
        <button type="button" class="back" (click)="back.emit()"><span aria-hidden="true">‹</span> {{ t().today }}</button>
      }
      <div class="steps">
        <button type="button" class="step" [attr.aria-label]="t().previous" (click)="step.emit(-1)">‹</button>
        <button type="button" class="step" [attr.aria-label]="t().next" (click)="step.emit(1)">›</button>
      </div>
    </div>
    <h3 class="weekday" aria-live="polite">
      <span class="long">{{ today.weekday }}</span>
      <span class="short">{{ today.shortLabel }}</span>
    </h3>
    <p class="date">{{ today.label }}</p>
    <p class="meta">
      @if (!isToday()) {
        {{ today.relative }} ·
      }
      {{ t().week(today.week) }}
    </p>

    <ul class="items">
      @if (today.holiday) {
        <li class="item">
          <span class="bar holiday" aria-hidden="true"></span>
          <span class="what">
            <span class="time">{{ t().holiday }}</span>
            <span class="title">{{ today.holiday }}</span>
          </span>
        </li>
      }
      @if (today.bridge; as bridge) {
        <li class="item">
          <span class="bar bridge" aria-hidden="true"></span>
          <span class="what">
            <span class="time">{{ t().bridge }}</span>
            <span class="title">{{ t().daysOff(bridge.days) }}</span>
            <span class="location">{{ bridge.span }}</span>
          </span>
        </li>
      }
      @for (countdown of today.countdowns; track countdown) {
        <li class="item">
          <span class="bar countdown" aria-hidden="true"></span>
          <span class="what">
            <span class="time">{{ t().countdown }}</span>
            <span class="title">{{ countdown }}</span>
          </span>
        </li>
      }
      @for (event of today.events; track $index) {
        <li class="item">
          <span class="bar" aria-hidden="true" [style.background]="event.color"></span>
          <span class="what">
            <span class="time">{{ event.time }}</span>
            <span class="title" [title]="event.calendar">{{ event.title }}</span>
            @if (event.location) {
              <span class="location">{{ event.location }}</span>
            }
          </span>
        </li>
      }
      @if (!today.holiday && !today.bridge && !today.countdowns.length && !today.events.length) {
        <li class="empty">{{ t().nothing }}</li>
      }
    </ul>

    @if (today.notice) {
      <p class="notice">{{ today.notice }}</p>
    }
    @if (comingUp(); as next) {
      <div class="coming-up item" role="group" [attr.aria-label]="t().comingUp">
        <span class="bar" aria-hidden="true" [class.countdown]="next.countdown" [style.background]="next.countdown ? null : next.color"></span>
        <span class="what">
          <span class="time">{{ t().comingUp }} · {{ next.when }}</span>
          <span class="title" [title]="next.calendar">{{ next.title }}</span>
          <span class="location">{{ next.date }}</span>
        </span>
      </div>
    }
  `,
  styleUrl: './day-view.css',
})
export class DayView {
  readonly day = input.required<CalendarDayView>();
  protected readonly t = localized({
    en: {
      today: 'Today',
      previous: 'Previous day',
      next: 'Next day',
      week: (week: number) => `Week ${week}`,
      holiday: 'Holiday',
      bridge: 'Fenstertag',
      daysOff: (days: number) => `${days} days off if you take it`,
      countdown: 'Countdown',
      nothing: 'Nothing on this day.',
      comingUp: 'Coming up',
    },
    de: {
      today: 'Heute',
      previous: 'Voriger Tag',
      next: 'Nächster Tag',
      week: (week) => `KW ${week}`,
      holiday: 'Feiertag',
      bridge: 'Fenstertag',
      daysOff: (days) => `${days} freie Tage, wenn du ihn nimmst`,
      countdown: 'Countdown',
      nothing: 'An diesem Tag ist nichts.',
      comingUp: 'Demnächst',
    },
  });
  /** Whether the day is today, so there is no way back to show. */
  readonly isToday = input(true);
  /** Coming Up, which doesn't change with the day shown. */
  readonly comingUp = input<ComingUp>();
  readonly back = output<void>();
  readonly step = output<number>();

  protected onKey(event: KeyboardEvent): void {
    if (event.target instanceof HTMLInputElement) return;
    if (event.key === 'Escape') {
      if (this.isToday()) return;
      event.preventDefault();
      event.stopPropagation();
      this.back.emit();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      this.step.emit(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }
}
