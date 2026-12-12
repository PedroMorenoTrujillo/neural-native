import { Component, computed, input, output, signal } from '@angular/core';
import { Text, View } from '@ng-native/components';
import { NeuNativePressable as Pressable } from '../foundation/native-pressable.js';

export interface NeuDetailItem {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly action?: string;
}

@Component({
  selector: 'neu-detail-list',
  imports: [Pressable, Text, View],
  styleUrl: '../foundation/mobile.css',
  styles: `
    .details { flex-direction: row; flex-wrap: wrap; }
    .cell { min-width: 0; gap: 5px; padding: 14px; }
    .data { font-size: 17px; font-weight: 600; color: var(--neu-text, #172033); }
    .link { font-size: 15px; font-weight: 600; color: var(--neu-accent, #3155d9); }
    .trigger { align-self: flex-start; max-width: 100%; }
  `,
  template: `
    <view class="details" [collapsable]="false" (layout)="width.set($event.nativeEvent.layout.width)">
      @for (item of items(); track item.id) {
        <view class="cell" [style.width]="cellWidth()">
          <text class="muted">{{ item.label }}</text>
          <text class="data">{{ item.value || emptyValue() }}</text>
          @if (item.action) {
            <pressable class="action trigger" accessibilityRole="button"
              [accessibilityLabel]="item.action + ' ' + item.label" (press)="action.emit(item)">
              <text class="link">{{ item.action }}</text>
            </pressable>
          }
        </view>
      }
    </view>`,
})
export class NeuDetailListComponent {
  readonly items = input.required<readonly NeuDetailItem[]>();
  readonly columns = input(3);
  readonly emptyValue = input('—');
  readonly action = output<NeuDetailItem>();
  protected readonly width = signal(0);
  readonly columnCount = computed(() => Math.max(1, Math.min(
    Math.floor(this.columns()) || 1, Math.floor(this.width() / 165), this.items().length,
  )));
  protected readonly cellWidth = computed(() => Math.floor(100000 / this.columnCount()) / 1000 + '%');
}
