import { Component, computed, input, model, output, signal } from '@angular/core';
import { Text, View } from '@ng-native/components';
import { NeuNativePressable as Pressable } from '../foundation/native-pressable.js';

export interface NeuTableColumn<Row> {
  readonly key: string;
  readonly label: string;
  readonly value: (row: Row) => string | number;
  readonly format?: (row: Row) => string;
  readonly align?: 'start' | 'end';
  readonly sortable?: boolean;
}

export interface NeuTableSort {
  readonly key: string;
  readonly direction: 'asc' | 'desc';
}

/** A responsive client-side table. The application owns the row objects and their stable IDs. */
@Component({
  selector: 'neu-table',
  imports: [View, Text, Pressable],
  styleUrl: '../foundation/mobile.css',
  styles: `
    .frame { background-color: var(--neu-surface, #fff); border-radius: 16px; overflow: hidden; }
    .line { flex-direction: row; align-items: center; gap: 8px; padding: 0 14px; }
    .record { min-height: 56px; padding-top: 12px; padding-bottom: 12px; border-top-width: 1px; border-color: var(--neu-surface-border, #e1e6ed); }
    .stacked { flex-direction: column; align-items: stretch; }
    .cell { flex: 1; min-width: 0; gap: 4px; }
    .heading { min-width: 48px; min-height: 48px; justify-content: center; }
    .compact { flex-grow: 1; }
    .end { text-align: right; }
    .active { background-color: var(--neu-tonal, #e9edfc); }
    .value { flex-shrink: 1; }
    .strong { font-weight: 600; }
    .highlight { color: var(--neu-accent, #3155d9); font-weight: 600; }
    .space { padding: 16px; }
  `,
  template: `
    <view class="frame outline" [collapsable]="false" (layout)="width.set($event.nativeEvent.layout.width)">
      <view class="line" [class.wrap]="compact()">
        @for (column of columns(); track column.key) {
          <pressable class="heading" [class.cell]="!compact()" [class.compact]="compact()" accessibilityRole="button"
            [disabled]="column.sortable === false" [accessibilityLabel]="column.label"
            [accessibilityValue]="{text: sort()?.key === column.key ? (sort()?.direction === 'asc' ? ascendingLabel() : descendingLabel()) : ''}"
            (press)="order(column)">
            <text class="muted" [class.end]="!compact() && column.align === 'end'" [class.highlight]="sort()?.key === column.key">{{ column.label }}{{ sort()?.key === column.key ? (sort()?.direction === 'asc' ? ' ↑' : ' ↓') : '' }}</text>
          </pressable>
        }
      </view>
      @for (row of visibleRows(); track row.id) {
        <pressable class="line record" [class.stacked]="compact()" [class.active]="selection() === row.id"
          accessibilityRole="button" [accessibilityLabel]="describe(row)" [accessibilityState]="{ selected: selection() === row.id }"
          (press)="selection.set(row.id); selected.emit(row)">
          @for (column of columns(); track column.key; let first = $first) {
            <view [class.cell]="!compact()" [class.row]="compact()">
              @if (compact()) { <text class="muted grow">{{ column.label }}</text> }
              <text class="label value" [class.strong]="first" [class.end]="column.align === 'end'">{{ display(column, row) }}</text>
            </view>
          }
        </pressable>
      } @empty { <text class="muted space">{{ emptyLabel() }}</text> }
    </view>`,
})
export class NeuTableComponent<Row extends { readonly id: string }> {
  readonly rows = input.required<readonly Row[]>();
  readonly columns = input.required<readonly NeuTableColumn<Row>[]>();
  readonly query = input('');
  readonly selection = model('');
  readonly sort = model<NeuTableSort | null>(null);
  readonly selected = output<Row>();
  readonly emptyLabel = input('No results');
  readonly ascendingLabel = input('Ascending');
  readonly descendingLabel = input('Descending');
  protected readonly width = signal(0);
  protected readonly compact = computed(() => this.width() < this.columns().length * 102 + 28);
  protected display(column: NeuTableColumn<Row>, row: Row): string {
    return column.format?.(row) ?? String(column.value(row));
  }
  protected describe(row: Row): string {
    return this.columns().map(c => c.label + ' ' + this.display(c, row)).join(', ');
  }
  protected order(column: NeuTableColumn<Row>): void {
    if (column.sortable === false) return;
    const old = this.sort();
    this.sort.set({ key: column.key, direction: old?.key === column.key && old.direction === 'asc' ? 'desc' : 'asc' });
  }
  readonly visibleRows = computed(() => {
    const query = this.query().trim().toLocaleLowerCase();
    const columns = this.columns();
    const rows = query ? this.rows().filter(row => columns.some(c =>
      this.display(c, row).toLocaleLowerCase().includes(query))) : this.rows();
    const sort = this.sort();
    const column = sort && columns.find(c => c.key === sort.key && c.sortable !== false);
    if (!sort || !column) return rows;
    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
    return [...rows].sort((a, b) => {
      const x = column.value(a), y = column.value(b);
      return (sort.direction === 'asc' ? 1 : -1) *
        (typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y)));
    });
  });
}
