import { Component, computed, input, model, output } from '@angular/core';
import { Text, View } from '@ng-native/components';
import { NeuNativePressable as Pressable } from '../foundation/native-pressable.js';
import { NeuInputComponent } from '../input/input.js';

export interface NeuCommand {
  readonly id: string;
  readonly label: string;
  readonly detail?: string;
  readonly keywords?: readonly string[];
  readonly disabled?: boolean;
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Inline search and command list. The host can present it in a sheet or a modal. */
@Component({
  selector: 'neu-command-palette',
  imports: [Pressable, Text, View, NeuInputComponent],
  styleUrl: '../foundation/mobile.css',
  styles: `
    .results { background-color: var(--neu-surface, #fff); border-radius: 16px; }
    .item { padding: 14px; min-height: 48px; }
    .copy { gap: 4px; }
    .rule { border-top-width: 1px; border-color: var(--neu-surface-border, #e1e6ed); }
    .indicator { font-weight: 600; font-size: 18px; color: var(--neu-accent, #3155d9); }
  `,
  template: `
    <view class="stack">
      <neu-input [label]="searchLabel()" [placeholder]="placeholder()" [(value)]="query" />
      <view class="results outline">
        @for (command of results(); track command.id; let first = $first) {
          <pressable class="row item" [class.rule]="!first" accessibilityRole="button"
            [accessibilityLabel]="command.label" [accessibilityHint]="command.detail || ''"
            [disabled]="!!command.disabled" (press)="execute(command)">
            <view class="grow copy">
              <text class="label">{{ command.label }}</text>
              @if (command.detail) { <text class="muted">{{ command.detail }}</text> }
            </view>
            @if (!command.disabled) { <text class="indicator">›</text> }
          </pressable>
        } @empty {
          <text class="muted item" accessibilityLiveRegion="polite">{{ emptyLabel() }}</text>
        }
      </view>
    </view>`,
})
export class NeuCommandPaletteComponent {
  readonly commands = input.required<readonly NeuCommand[]>();
  readonly query = model('');
  readonly searchLabel = input('Search commands');
  readonly placeholder = input('Type to filter');
  readonly emptyLabel = input('No commands found');
  readonly commandAction = output<NeuCommand>();
  readonly results = computed(() => {
    const query = normalize(this.query().trim());
    if (!query) return this.commands();
    const parts = query.split(/\s+/);
    return this.commands().filter(command => {
      const text = normalize([command.label, command.detail, ...(command.keywords ?? [])].join(' '));
      return parts.every(part => text.includes(part));
    });
  });
  protected execute(command: NeuCommand): void {
    if (!command.disabled) this.commandAction.emit(command);
  }
}
