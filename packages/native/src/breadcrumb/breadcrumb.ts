import { Component, computed, input, output, signal } from '@angular/core';
import { Text, View } from '@ng-native/components';
import { NeuNativePressable as Pressable } from '../foundation/native-pressable.js';

export interface NeuBreadcrumbItem {
  readonly id: string;
  readonly label: string;
  readonly disabled?: boolean;
}

/** The last item represents the current location. The application owns navigation. */
@Component({
  selector: 'neu-breadcrumb',
  imports: [Pressable, Text, View],
  styleUrl: '../foundation/mobile.css',
  styles: `
    .path { flex-direction: row; align-items: center; flex-wrap: wrap; gap: 4px; }
    .crumb { min-height: 48px; min-width: 48px; max-width: 100%; padding: 6px; justify-content: center; }
    .link { color: var(--neu-accent, #3155d9); font-size: 16px; font-weight: 600; }
    .here { font-weight: 600; }
  `,
  template: `
    <view class="path" [collapsable]="false" (layout)="width.set($event.nativeEvent.layout.width)">
      @if (compact()) {
        <pressable class="action" accessibilityRole="button"
          [accessibilityLabel]="expanded() ? collapseLabel() : expandLabel()"
          [accessibilityState]="{ expanded: expanded() }" (press)="expanded.set(!expanded())">
          <text class="link">{{ expanded() ? '−' : '…' }}</text>
        </pressable>
      }
      @for (item of visible(); track item.id; let last = $last; let first = $first) {
        @if (!first || (compact() && !expanded())) { <text class="muted" [accessible]="false">{{ separator() }}</text> }
        @if (last) {
          <text class="label here" accessibilityRole="header">{{ item.label }}</text>
        } @else {
          <pressable class="crumb" accessibilityRole="button" [accessibilityLabel]="item.label"
            [disabled]="!!item.disabled" (press)="navigate(item)">
            <text [class]="item.disabled ? 'muted' : 'link'">{{ item.label }}</text>
          </pressable>
        }
      }
    </view>`,
})
export class NeuBreadcrumbComponent {
  readonly items = input.required<readonly NeuBreadcrumbItem[]>();
  readonly separator = input('›');
  readonly expandLabel = input('Show full path');
  readonly collapseLabel = input('Collapse path');
  readonly selected = output<NeuBreadcrumbItem>();
  protected readonly expanded = signal(false);
  protected readonly width = signal(0);
  protected readonly compact = computed(() => this.items().length > 3 && this.width() < 560);
  readonly visible = computed(() => this.compact() && !this.expanded() ? this.items().slice(-2) : this.items());
  protected navigate(item: NeuBreadcrumbItem): void {
    if (item.disabled) return;
    this.expanded.set(false);
    this.selected.emit(item);
  }
}
