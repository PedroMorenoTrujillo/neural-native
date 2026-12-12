import { Component, computed, input, model, output, signal } from '@angular/core';
import { Text, View } from '@ng-native/components';
import { NeuNativePressable as Pressable } from '../foundation/native-pressable.js';
import { isoDate, todayISO } from '../foundation/calendar.js';

/** Wall-clock times in the same local calendar as date. Use YYYY-MM-DD and HH:mm. */
export interface NeuSchedulerEvent {
  readonly id: string;
  readonly title: string;
  readonly date: string;
  readonly start: string;
  readonly end: string;
  readonly detail?: string;
}

function offset(date: Date, days: number): string {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.getUTCFullYear() < 1 || d.getUTCFullYear() > 9999 ? '' : d.toISOString().slice(0, 10);
}
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

@Component({
  selector: 'neu-scheduler',
  imports: [View, Text, Pressable],
  styleUrl: '../foundation/mobile.css',
  styles: `
    .spread { justify-content: space-between; }
    .month { text-align: center; flex-shrink: 1; }
    .week { flex-direction: row; flex-wrap: wrap; gap: 2px; }
    .day { flex-grow: 1; width: 0; min-width: 44px; align-items: center; min-height: 76px; justify-content: center; gap: 3px; border-radius: 14px; }
    .split { width: 22%; min-height: 64px; }
    .date { font-weight: 700; font-size: 17px; }
    .dot { width: 5px; height: 5px; background-color: var(--neu-accent, #3155d9); border-radius: 3px; }
    .light { background-color: var(--neu-on-accent, #fff); }
    .hidden { opacity: 0; }
    .board { flex-direction: row; flex-wrap: wrap; gap: 8px; }
    .agenda { gap: 10px; }
    .appointment { border-radius: 14px; padding: 14px; gap: 5px; background-color: var(--neu-surface, #fff); border-left-width: 4px; border-left-color: var(--neu-accent, #3155d9); }
    .chosen { background-color: var(--neu-tonal, #e9edfc); }
    .time { font-size: 14px; font-weight: 600; color: var(--neu-accent, #3155d9); }
  `,
  template: `
    <view class="stack" [collapsable]="false" (layout)="width.set($event.nativeEvent.layout.width)">
      <view class="row spread">
        <pressable class="action" accessibilityRole="button" [accessibilityLabel]="previousLabel()"
          [disabled]="!previous()" (press)="changeDay(previous())"><text class="title">‹</text></pressable>
        <text class="title month">{{ heading() }}</text>
        <pressable class="action" accessibilityRole="button" [accessibilityLabel]="nextLabel()"
          [disabled]="!next()" (press)="changeDay(next())"><text class="title">›</text></pressable>
      </view>
      <view class="week">
        @for (day of week(); track day.date) {
          <pressable class="day" [class.split]="width() < 320" [class.selected]="day.date === active()" accessibilityRole="button"
            [accessibilityLabel]="day.date" [accessibilityState]="{ selected: day.date === active() }" (press)="changeDay(day.date)">
            <text [class]="day.date === active() ? 'selected-text' : 'muted'">{{ day.short }}</text>
            <text class="date" [class.selected-text]="day.date === active()" [class.label]="day.date !== active()">{{ day.number }}</text>
            <view class="dot" [class.light]="day.date === active()" [class.hidden]="!day.items.length" />
          </pressable>
        }
      </view>
      <view class="board">
        @for (day of displayedDays(); track day.date) {
          <view class="agenda" [style.width]="dayWidth()">
            <text class="muted">{{ day.label }}</text>
            @for (item of day.items; track item.id) {
              <pressable class="appointment outline" [class.chosen]="selection() === item.id" accessibilityRole="button"
                [accessibilityLabel]="item.title" [accessibilityState]="{ selected: selection() === item.id }"
                [accessibilityHint]="item.start + ' – ' + item.end + ' ' + (item.detail || '')"
                (press)="date.set(day.date); selection.set(item.id); selected.emit(item)">
                <text class="time">{{ item.start }} – {{ item.end }}</text>
                <text class="title">{{ item.title }}</text>
                @if (item.detail) { <text class="muted">{{ item.detail }}</text> }
              </pressable>
            } @empty { <text class="muted">{{ emptyLabel() }}</text> }
          </view>
        }
      </view>
    </view>`,
})
export class NeuSchedulerComponent {
  readonly date = model(todayISO());
  readonly events = input.required<readonly NeuSchedulerEvent[]>();
  readonly locale = input('en');
  readonly firstDay = input<0 | 1>(1);
  readonly view = input<'auto' | 'day' | 'week'>('auto');
  readonly selection = model('');
  readonly selected = output<NeuSchedulerEvent>();
  readonly previousLabel = input('Previous week');
  readonly nextLabel = input('Next week');
  readonly emptyLabel = input('No events');
  protected readonly width = signal(0);
  protected readonly base = computed(() => isoDate(this.date()) ?? isoDate(todayISO())!);
  protected readonly active = computed(() => offset(this.base(), 0));
  protected readonly previous = computed(() => offset(this.base(), -7));
  protected readonly next = computed(() => offset(this.base(), 7));
  protected readonly heading = computed(() => this.format(this.base(), { month: 'long', year: 'numeric' }));
  protected changeDay(day: string): void {
    if (day && day !== this.date()) {
      this.date.set(day);
      this.selection.set('');
    }
  }
  private format(d: Date, options: Intl.DateTimeFormatOptions): string {
    try { return d.toLocaleDateString(this.locale(), { ...options, timeZone: 'UTC' }); }
    catch { return d.toLocaleDateString('en', { ...options, timeZone: 'UTC' }); }
  }
  readonly week = computed(() => {
    const base = this.base();
    const start = (base.getUTCDay() - this.firstDay() + 7) % 7;
    const items = this.events().filter(e => timePattern.test(e.start) && timePattern.test(e.end) && e.start < e.end)
      .sort((a, b) => a.start.localeCompare(b.start));
    return Array.from({ length: 7 }, (_, i) => offset(base, i - start)).filter(Boolean).map(date => {
      const d = isoDate(date)!;
      return { date, number: d.getUTCDate(), short: this.format(d, { weekday: 'narrow' }),
        label: this.format(d, { weekday: 'long', day: 'numeric', month: 'short' }),
        items: items.filter(e => e.date === date) };
    });
  });
  protected readonly displayedDays = computed(() =>
    this.view() === 'week' || (this.view() === 'auto' && this.width() >= 680)
      ? this.week() : this.week().filter(d => d.date === this.active()));
  protected readonly dayWidth = computed(() => {
    if (this.displayedDays().length <= 1) return '100%';
    const columns = Math.min(7, Math.max(1, Math.floor(this.width() / 195)));
    return columns === 1 ? '100%' : Math.floor((this.width() - 8 * (columns - 1)) / columns) + 'px';
  });
}
