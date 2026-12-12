import { Component, computed, input, model, output, signal } from '@angular/core';
import { Text, View } from '@ng-native/components';
import { NeuNativePressable as Pressable } from '../foundation/native-pressable.js';

export interface NeuKanbanColumn {
  readonly id: string;
  readonly label: string;
  readonly limit?: number;
}
export interface NeuKanbanCard {
  readonly id: string;
  readonly column: string;
  readonly title: string;
  readonly description?: string;
  readonly tag?: string;
  readonly disabled?: boolean;
}
export interface NeuKanbanMove {
  readonly id: string;
  readonly from: string;
  readonly to: string;
}

@Component({
  selector: 'neu-kanban',
  imports: [View, Text, Pressable],
  styleUrl: '../foundation/mobile.css',
  styles: `
    .lanes { flex-direction: row; align-items: flex-start; gap: 14px; }
    .lane { flex: 1; min-width: 0; gap: 12px; }
    .ticket { border-radius: 16px; background-color: var(--neu-surface, #fff); overflow: hidden; }
    .body { padding: 16px; gap: 6px; min-height: 48px; }
    .category { font-weight: 700; font-size: 13px; color: var(--neu-accent, #3155d9); }
    .tabs { gap: 6px; flex-direction: row; flex-wrap: wrap; }
    .tab { flex-grow: 1; min-height: 48px; padding: 10px; align-items: center; justify-content: center; background-color: var(--neu-tonal, #e9edfc); border-radius: 12px; }
    .current { background-color: var(--neu-accent, #3155d9); }
    .destinations { padding: 0 12px 12px; gap: 6px; }
  `,
  template: `
    <view class="stack" [collapsable]="false" (layout)="width.set($event.nativeEvent.layout.width)">
      @if (compact()) {
        <view class="tabs">
          @for (lane of lanes(); track lane.id) {
            <pressable class="tab" [class.current]="lane.id === active()" accessibilityRole="tab"
              [accessibilityState]="{ selected: lane.id === active() }" [accessibilityLabel]="lane.label"
              [accessibilityValue]="{ text: count(lane) }" (press)="current.set(lane.id); expanded.set(null)">
              <text [class]="lane.id === active() ? 'selected-text' : 'label'">{{ lane.label }} · {{ count(lane) }}</text>
            </pressable>
          }
        </view>
      }
      <view class="lanes">
        @for (lane of shown(); track lane.id) {
          <view class="lane">
            @if (!compact()) { <text class="title">{{ lane.label }} · {{ count(lane) }}</text> }
            @for (card of lane.items; track card.id) {
              <view class="ticket outline">
                <pressable class="body" accessibilityRole="button"
                  [accessibilityLabel]="card.title" [accessibilityHint]="card.description || ''"
                  [disabled]="readonly() || !!card.disabled" [accessibilityState]="{expanded: expanded() === card.id}"
                  (press)="expanded.set(expanded() === card.id ? null : card.id)">
                  @if (card.tag) { <text class="category">{{ card.tag }}</text> }
                  <text class="title">{{ card.title }}</text>
                  @if (card.description) { <text class="muted">{{ card.description }}</text> }
                </pressable>
                @if (expanded() === card.id && !readonly() && !card.disabled) {
                  <view class="destinations">
                    @for (target of lanes(); track target.id) {
                      @if (target.id !== lane.id) {
                        <pressable class="action" accessibilityRole="button" [disabled]="full(target)"
                          [accessibilityLabel]="moveLabel() + ' ' + target.label" (press)="move(card, target.id)">
                          <text class="label">{{ moveLabel() }} {{ target.label }}{{ full(target) ? ' · ' + fullLabel() : '' }}</text>
                        </pressable>
                      }
                    }
                  </view>
                }
              </view>
            } @empty { <text class="muted">{{ emptyLabel() }}</text> }
          </view>
        }
      </view>
    </view>`,
})
export class NeuKanbanComponent {
  readonly columns = input.required<readonly NeuKanbanColumn[]>();
  readonly cards = model.required<readonly NeuKanbanCard[]>();
  readonly current = model('');
  readonly cardMove = output<NeuKanbanMove>();
  readonly readonly = input(false);
  readonly moveLabel = input('Move to');
  readonly emptyLabel = input('No cards');
  readonly fullLabel = input('Full');
  protected readonly expanded = signal<string | null>(null);
  protected readonly width = signal(0);
  protected readonly lanes = computed(() => this.columns().map(lane => ({
    ...lane, items: this.cards().filter(card => card.column === lane.id),
  })));
  protected readonly active = computed(() =>
    this.lanes().find(l => l.id === this.current())?.id ?? this.lanes()[0]?.id);
  protected readonly compact = computed(() => this.width() < 238 * this.lanes().length);
  protected readonly shown = computed(() => this.compact() ?
    this.lanes().filter(l => l.id === this.active()) : this.lanes());
  protected count(lane: NeuKanbanColumn & { items: readonly NeuKanbanCard[] }): string {
    return String(lane.items.length) + (lane.limit === undefined ? '' : '/' + lane.limit);
  }
  protected full(lane: NeuKanbanColumn & { items: readonly NeuKanbanCard[] }): boolean {
    return lane.limit !== undefined && lane.items.length >= lane.limit;
  }
  protected move(card: NeuKanbanCard, to: string): void {
    const target = this.lanes().find(l => l.id === to);
    if (!target || this.full(target) || card.disabled || this.readonly() || card.column === to) return;
    this.cards.update(cards => cards.map(c => c.id === card.id ? { ...c, column: to } : c));
    this.expanded.set(null);
    this.current.set(to);
    this.cardMove.emit({ id: card.id, from: card.column, to });
  }
}
