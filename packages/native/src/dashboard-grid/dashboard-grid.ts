import { Component, computed, contentChildren, Directive, inject, input, model, signal, TemplateRef } from '@angular/core';
import { Text, View } from '@ng-native/components';
import { NeuNativePressable as Pressable } from '../foundation/native-pressable.js';
import { NgTemplateOutlet } from '@angular/common';

/** Each tile ID must be stable and unique within the dashboard. */
@Directive({ selector: 'ng-template[neuDashboardTile]' })
export class NeuDashboardTileDirective {
  readonly id = input.required<string>({ alias: 'neuDashboardTile' });
  readonly label = input.required<string>();
  readonly span = input(1);
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

@Component({
  selector: 'neu-dashboard-grid',
  imports: [View, Text, Pressable, NgTemplateOutlet],
  styleUrl: '../foundation/mobile.css',
  styles: `
    .grid { flex-wrap: wrap; flex-direction: row; gap: 10px; }
    .slot { flex-grow: 1; min-width: 0; }
    .tile { flex-grow: 1; gap: 8px; }
    .framed { background-color: var(--neu-surface, #fff); border-radius: 16px; padding: 14px; }
    .controls { flex-direction: row; gap: 8px; align-items: center; }
    .disabled { opacity: 0.4; }
  `,
  template: `
    <view [collapsable]="false" (layout)="width.set($event.nativeEvent.layout.width)">
      <view class="grid">
        @for (tile of tiles(); track tile.id(); let index = $index; let first = $first; let last = $last) {
          <view class="slot" [style.width]="tileWidth(tile.span())">
            <view class="tile" [class.framed]="framed()" [class.outline]="framed()">
              @if (framed()) { <text class="muted">{{ tile.label() }}</text> }
              <ng-container [ngTemplateOutlet]="tile.template" />
              @if (editing()) {
                <view class="controls">
                  <pressable class="action grow" [class.disabled]="first" [disabled]="first"
                    accessibilityRole="button" [accessibilityLabel]="earlierLabel() + ' ' + tile.label()"
                    (press)="move(index, -1)"><text class="title">←</text></pressable>
                  <pressable class="action grow" [class.disabled]="last" [disabled]="last"
                    accessibilityRole="button" [accessibilityLabel]="laterLabel() + ' ' + tile.label()"
                    (press)="move(index, 1)"><text class="title">→</text></pressable>
                </view>
              }
            </view>
          </view>
        }
      </view>
    </view>`,
})
export class NeuDashboardGridComponent {
  readonly order = model<readonly string[]>([]);
  readonly columns = input(4);
  readonly minTileWidth = input(160);
  /** Disable the default frame and title for tiles with their own heading and surface. */
  readonly framed = input(true);
  readonly editing = input(false);
  readonly earlierLabel = input('Move earlier');
  readonly laterLabel = input('Move later');
  private readonly content = contentChildren(NeuDashboardTileDirective);
  protected readonly width = signal(0);
  protected readonly tiles = computed(() => {
    const rank = new Map(this.order().map((id, i) => [id, i]));
    const last = this.order().length;
    return [...this.content()].sort((a, b) => (rank.get(a.id()) ?? last) - (rank.get(b.id()) ?? last));
  });
  readonly columnCount = computed(() => {
    const max = Math.max(1, Math.floor(this.columns()) || 1);
    const min = Math.max(120, this.minTileWidth() || 160);
    return Math.max(1, Math.min(max, Math.floor((this.width() + 10) / (min + 10))));
  });
  protected tileWidth(span: number): string {
    const columns = this.columnCount();
    const count = Math.max(1, Math.floor(span) || 1);
    if (count >= columns) return '100%';
    // Reserve the gaps between tiles. A spanning tile also covers the gaps within its span.
    return Math.floor((this.width() + 10) * count / columns - 10) + 'px';
  }
  protected move(index: number, step: number): void {
    const order = this.tiles().map(t => t.id());
    if (!this.editing() || index + step < 0 || index + step >= order.length) return;
    const [item] = order.splice(index, 1);
    order.splice(index + step, 0, item);
    this.order.set(order);
  }
}
