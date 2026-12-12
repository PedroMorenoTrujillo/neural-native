import { Component, signal } from '@angular/core';
import { cleanup, fireEvent, render, screen, userEvent } from '@ng-native/testing';
import { Text } from '@ng-native/components';
import { afterEach, expect, test } from 'vitest';
import { NeuDashboardGridComponent, NeuDashboardTileDirective } from './dashboard-grid/dashboard-grid.ts';
import { NeuKanbanComponent } from './kanban/kanban.ts';
import { NeuSchedulerComponent } from './scheduler/scheduler.ts';
import { NeuTableComponent } from './table/table.ts';

afterEach(cleanup);

test('table sorts raw amounts, filters formatted cells and preserves input order', async () => {
  const rows = [{ id: 'a', amount: 100 }, { id: 'b', amount: 9 }];
  const columns = [{ key: 'amount', label: 'Total', value: (row: typeof rows[number]) => row.amount,
    format: (row: typeof rows[number]) => '$' + row.amount }];
  const r = await render(NeuTableComponent<typeof rows[number]>, { inputs: { rows, columns } });
  const user = userEvent.setup();
  await user.press(screen.getByRole('button', { name: 'Total' }));
  expect(r.instance.visibleRows().map(x => x.id)).toEqual(['b', 'a']);
  expect(rows[0].id).toBe('a');
  await user.press(screen.getByRole('button', { name: 'Total $9' }));
  expect(r.instance.selection()).toBe('b');
  await user.press(screen.getByRole('button', { name: 'Total' }));
  expect(r.instance.visibleRows()[0].id).toBe('a');
  await r.rerender({ inputs: { query: '$9' } });
  expect(r.instance.visibleRows()).toEqual([rows[1]]);
});

test('agenda traverses leap day, orders appointments and omits invalid times', async () => {
  const date = '2028-02-29';
  const events = [
    { id: 'later', date, start: '11:00', end: '12:00', title: 'Lunch' },
    { id: 'first', date, start: '09:00', end: '10:00', title: 'Review' },
    { id: 'bad', date, start: '14:00', end: '13:00', title: 'Invalid' },
  ];
  const r = await render(NeuSchedulerComponent, { inputs: { events, date: '2028-02-28' } });
  const user = userEvent.setup();
  await user.press(screen.getByRole('button', { name: date }));
  expect(r.instance.week()[1].items.map(e => e.id)).toEqual(['first', 'later']);
  await user.press(screen.getByRole('button', { name: 'Review' }));
  expect(r.instance.selection()).toBe('first');
  await user.press(screen.getByRole('button', { name: 'Next week' }));
  expect(r.instance.date()).toBe('2028-03-07');
  expect(r.instance.selection()).toBe('');
  await user.press(screen.getByRole('button', { name: 'Previous week' }));
  expect(r.instance.date()).toBe(date);
});

test('board protects full lanes and emits exactly one move without mutating its input', async () => {
  const cards = [{ id: 'a', title: 'Icons', column: 'open' }];
  const columns = [{ id: 'open', label: 'Open' }, { id: 'busy', label: 'Busy', limit: 0 }, { id: 'closed', label: 'Done' }];
  const r = await render(NeuKanbanComponent, { inputs: { cards, columns } });
  const user = userEvent.setup();
  const moves: string[] = [];
  r.instance.cardMove.subscribe(move => moves.push(move.to));
  await user.press(screen.getByRole('button', { name: 'Icons' }));
  await user.press(screen.getByRole('button', { name: 'Move to Busy' }));
  expect(r.instance.cards()[0].column).toBe('open');
  await user.press(screen.getByRole('button', { name: 'Move to Done' }));
  expect(moves).toEqual(['closed']);
  expect(r.instance.current()).toBe('closed');
  expect(r.instance.cards()[0].column).toBe('closed');
  expect(cards[0].column).toBe('open');
});

@Component({
  selector: 'test-adaptive-dashboard',
  imports: [NeuDashboardGridComponent, NeuDashboardTileDirective, Text],
  template: `
    <neu-dashboard-grid [editing]="true" [(order)]="order">
      <ng-template neuDashboardTile="a" label="Alpha" [span]="0"><text>One</text></ng-template>
      <ng-template neuDashboardTile="b" label="Beta"><text>Two</text></ng-template>
    </neu-dashboard-grid>`,
})
class DashboardHost {
  readonly order = signal<readonly string[]>(['unknown', 'b']);
}

test('dashboard resolves saved order against current templates and allows reordering', async () => {
  const r = await render(DashboardHost);
  const user = userEvent.setup();
  await user.press(screen.getByRole('button', { name: 'Move later Beta' }));
  expect(r.instance.order()).toEqual(['a', 'b']);
  await user.press(screen.getByRole('button', { name: 'Move earlier Beta' }));
  expect(r.instance.order()).toEqual(['b', 'a']);
});

test('unformatted table values support text ordering and disabled headers', async () => {
  const rows = [{ id: 'B10' }, { id: 'B2' }];
  const columns = [{ key: 'id', label: 'Ref', value: (row: typeof rows[number]) => row.id }];
  const r = await render(NeuTableComponent<typeof rows[number]>, { inputs: { rows, columns, sort: { key: 'id', direction: 'asc' } } });
  expect(r.instance.visibleRows()[0].id).toBe('B2');
  await r.rerender({ inputs: { columns: [{ ...columns[0], sortable: false }] } });
  expect(r.instance.visibleRows()).toEqual(rows);
  await r.rerender({ inputs: { query: 'missing' } });
  expect(r.instance.visibleRows()).toEqual([]);
});

test('agenda handles invalid dates and locales and bounds its last week', async () => {
  const r = await render(NeuSchedulerComponent, { inputs: {
    date: 'not-a-date', firstDay: 0, events: [], locale: 'invalid locale', view: 'week',
  } });
  expect(r.instance.week()).toHaveLength(7);
  await r.rerender({ inputs: { date: '9999-12-31' } });
  expect(r.instance.week().at(-1)?.date).toBe('9999-12-31');
  await r.rerender({ inputs: { date: '0001-01-01' } });
  expect(r.instance.week()[0].date).toBe('0001-01-01');
});

test('board retains unrelated cards and copes with removal of all columns', async () => {
  const cards = [{ id: 'first', title: 'Review', column: 'open' }, { id: 'second', title: 'Ship', column: 'open' }];
  const columns = [{ id: 'open', label: 'Open' }, { id: 'done', label: 'Done' }];
  const r = await render(NeuKanbanComponent, { inputs: { cards, columns, current: 'deleted' } });
  const user = userEvent.setup();
  await user.press(screen.getByRole('button', { name: 'Review' }));
  await user.press(screen.getByRole('button', { name: 'Move to Done' }));
  expect(r.instance.cards()[1]).toBe(cards[1]);
  await r.rerender({ inputs: { columns: [] } });
  expect(screen.queryByRole('button', { name: 'Review' })).toBeNull();
});

test('dashboard keeps at least one column even for zero width settings', async () => {
  const r = await render(NeuDashboardGridComponent, { inputs: { columns: 0, minTileWidth: 0 } });
  expect(r.instance.columnCount()).toBe(1);
});

test('resizing a board keeps the active lane and shows adjacent lanes only when they fit', async () => {
  const columns = [{ id: 'todo', label: 'Todo' }, { id: 'done', label: 'Done' }];
  const cards = [{ id: 'a', title: 'Choose', column: 'todo' }, { id: 'b', title: 'Ship', column: 'done' }];
  await render(NeuKanbanComponent, { inputs: { columns, cards, current: 'done' } });
  const view = screen.getByRole('tab', { name: 'Done' }).parent!.parent!;
  expect(screen.queryByRole('button', { name: 'Choose' })).toBeNull();
  await fireEvent.layout(view, { width: 900, height: 600 });
  expect(screen.getByRole('button', { name: 'Choose' })).toBeDefined();
  expect(screen.getByRole('button', { name: 'Ship' })).toBeDefined();
  await fireEvent.layout(view, { width: 320, height: 600 });
  expect(screen.queryByRole('button', { name: 'Choose' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Ship' })).toBeDefined();
});

test('agenda expands to the week and collapses back onto the selected date', async () => {
  const events = [{ id: 'a', date: '2026-12-10', start: '11:00', end: '12:00', title: 'Meeting' }];
  const r = await render(NeuSchedulerComponent, { inputs: { events, date: '2026-12-09' } });
  const view = screen.getByRole('button', { name: 'Next week' }).parent!.parent!;
  expect(screen.queryByRole('button', { name: 'Meeting' })).toBeNull();
  await fireEvent.layout(view, { width: 1024, height: 700 });
  const day = () => screen.getByRole('button', { name: '2026-12-10' });
  const agenda = () => screen.getByRole('button', { name: 'Meeting' }).parent!;
  expect(agenda().props.width).toBe(198);
  expect(agenda().parent!.props.columnGap).toBe(8);
  expect(agenda().parent!.props.marginLeft ?? 0).toBeGreaterThanOrEqual(0);
  await userEvent.setup().press(screen.getByRole('button', { name: 'Meeting' }));
  await fireEvent.layout(view, { width: 296, height: 600 });
  expect(day().props.minWidth).toBe(44);
  expect(day().props.width).toBe('22%');
  await userEvent.setup().press(day());
  expect(r.instance.selection()).toBe('a');
  expect(agenda().props.width).toBe('100%');
  await fireEvent.layout(view, { width: 320, height: 600 });
  expect(day().props.width).toBe(0);
  expect(day().parent!.props.columnGap).toBe(2);
  expect(day().props.minWidth * 7 + day().parent!.props.columnGap * 6).toBeLessThanOrEqual(320);
  expect(r.instance.date()).toBe('2026-12-10');
  expect(r.instance.selection()).toBe('a');
  expect(screen.getByRole('button', { name: 'Meeting' })).toBeDefined();
});

test('table switches between labeled and aligned records without losing the selection', async () => {
  const columns = [{ key: 'id', label: 'Client', value: (row: { id: string }) => row.id }];
  const r = await render(NeuTableComponent, { inputs: { rows: [{ id: 'Cove' }], columns } });
  const row = screen.getByRole('button', { name: 'Client Cove' });
  await userEvent.setup().press(row);
  await fireEvent.layout(row.parent!, { width: 768, height: 600 });
  expect(screen.getAllByText('Client')).toHaveLength(1);
  await fireEvent.layout(row.parent!, { width: 120, height: 600 });
  expect(screen.getAllByText('Client')).toHaveLength(2);
  expect(screen.getByRole('button', { name: 'Client' }).props.minWidth).toBe(48);
  expect(r.instance.selection()).toBe('Cove');
});

test('tiles reflow from a single column up to the configured maximum', async () => {
  await render(DashboardHost);
  const slot = () => screen.getByText('One').parent!.parent!;
  const view = () => slot().parent!.parent!;
  await fireEvent.layout(view(), { width: 280, height: 600 });
  expect(slot().props.width).toBe('100%');
  await fireEvent.layout(view(), { width: 360, height: 600 });
  const grid = slot().parent!.props;
  expect(grid.marginRight ?? 0).toBeGreaterThanOrEqual(0);
  expect(grid.columnGap).toBe(10);
  expect(slot().props.width * 2 + grid.columnGap).toBe(360);
  await fireEvent.layout(view(), { width: 1440, height: 600 });
  expect(slot().props.width).toBe(352);
});

test('a stale move cannot bypass a read-only board, a full target or a disabled card', async () => {
  const columns = [{ id: 'todo', label: 'Todo' }, { id: 'done', label: 'Done' }, { id: 'busy', label: 'Busy', limit: 0 }];
  const card = { id: 'a', title: 'Release', column: 'todo' };
  const r = await render(NeuKanbanComponent, { inputs: { columns, cards: [card] } });
  const moved: string[] = [];
  r.instance.cardMove.subscribe(event => moved.push(event.to));
  for (const to of ['missing', 'busy', 'todo']) r.instance['move'](card, to);
  r.instance['move']({ ...card, disabled: true }, 'done');
  await r.rerender({ inputs: { readonly: true } });
  r.instance['move'](card, 'done');
  expect(r.instance.cards()).toEqual([card]);
  expect(moved).toEqual([]);
});

test('dashboard rejects edits outside its bounds and normalizes a zero span', async () => {
  const r = await render(NeuDashboardGridComponent, { inputs: { order: ['a'], editing: true } });
  r.instance['move'](0, -1);
  r.instance['move'](0, 1);
  expect(r.instance.order()).toEqual(['a']);
  r.instance['width'].set(360);
  expect(r.instance['tileWidth'](0)).toBe('175px');
});
