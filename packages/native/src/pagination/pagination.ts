import { Component, computed, input, model, signal } from '@angular/core';
import { Text, View } from '@ng-native/components';
import { NeuNativePressable as Pressable } from '../foundation/native-pressable.js';

function positive(n: number, fallback: number): number {
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : fallback;
}

/** One-based page numbers. Total is the number of records, not the page count. */
@Component({
  selector: 'neu-pagination',
  imports: [Pressable, Text, View],
  styleUrl: '../foundation/mobile.css',
  styles: `
    .pages { flex-direction: row; justify-content: center; align-items: center; flex-wrap: wrap; gap: 6px; }
    .off { opacity: 0.45; }
    .step { font-size: 22px; color: var(--neu-text, #172033); }
    .number { padding: 6px; }
    .counter { text-align: center; }
  `,
  template: `
    <view class="stack" [collapsable]="false" (layout)="width.set($event.nativeEvent.layout.width)">
      <view class="pages">
        <pressable class="action" accessibilityRole="button" [accessibilityLabel]="previousLabel()"
          [disabled]="current() <= 1" [class.off]="current() <= 1" (press)="page.set(current() - 1)">
          <text class="step">‹</text>
        </pressable>
        @for (n of numbers(); track n) {
          <pressable class="action number" [class.selected]="n === current()" accessibilityRole="button"
            [accessibilityLabel]="pageLabel() + ' ' + n" [accessibilityState]="{ selected: n === current() }"
            (press)="page.set(n)">
            <text [class]="n === current() ? 'selected-text' : 'label'">{{ n }}</text>
          </pressable>
        }
        <pressable class="action" accessibilityRole="button" [accessibilityLabel]="nextLabel()"
          [disabled]="current() >= pageCount()" [class.off]="current() >= pageCount()" (press)="page.set(current() + 1)">
          <text class="step">›</text>
        </pressable>
      </view>
      <text class="muted counter" accessibilityLiveRegion="polite">{{ pageCount() ? pageLabel() + " " + current() + " / " + pageCount() : emptyLabel() }}</text>
    </view>`,
})
export class NeuPaginationComponent {
  readonly total = input.required<number>();
  readonly pageSize = input(10);
  readonly page = model(1);
  readonly maxVisible = input(7);
  readonly emptyLabel = input('No pages');
  readonly pageLabel = input('Page');
  readonly previousLabel = input('Previous page');
  readonly nextLabel = input('Next page');
  protected readonly width = signal(0);
  readonly pageCount = computed(() => Math.ceil(positive(this.total(), 0) / positive(this.pageSize(), 10)));
  readonly current = computed(() => Math.min(this.pageCount(), positive(this.page(), 1)));
  readonly numbers = computed(() => {
    const total = this.pageCount();
    const cell = Math.max(54, String(total).length * 11 + 20);
    const count = Math.min(total, positive(this.maxVisible(), 7), Math.max(1, Math.floor((this.width() - 102) / cell)));
    const start = Math.max(1, Math.min(this.current() - Math.floor(count / 2), total - count + 1));
    return Array.from({ length: count }, (_, i) => start + i);
  });
}
