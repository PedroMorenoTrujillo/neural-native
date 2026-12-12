import { cleanup, fireEvent, render, screen, userEvent } from '@ng-native/testing';
import { afterEach, expect, test } from 'vitest';
import { NeuBreadcrumbComponent } from './breadcrumb/breadcrumb.ts';
import { NeuPaginationComponent } from './pagination/pagination.ts';
import { NeuDetailListComponent } from './detail-list/detail-list.ts';
import { NeuCommandPaletteComponent } from './command-palette/command-palette.ts';

afterEach(cleanup);

const press = (name: string) => userEvent.setup().press(screen.getByRole('button', { name }));

test('breadcrumb reveals parents, respects disabled items and collapses after navigation', async () => {
  const items = ['Studio', 'Library', 'Files', 'Home'].map((label, i) => ({ id: String(i), label, disabled: i === 1 }));
  const r = await render(NeuBreadcrumbComponent, { inputs: { items } });
  const selected: string[] = [];
  r.instance.selected.subscribe(item => selected.push(item.id));
  expect(r.instance.visible()).toEqual(items.slice(-2));
  expect(screen.queryByRole('button', { name: 'Home' })).toBeNull();
  await press('Show full path');
  expect(r.instance.visible()).toEqual(items);
  await press('Library');
  expect(selected).toEqual([]);
  await press('Collapse path');
  await press('Show full path');
  await press('Studio');
  expect(selected).toEqual(['0']);
  expect(r.instance.visible()).toEqual(items.slice(-2));
  await fireEvent.layout(screen.getByRole('button', { name: 'Files' }).parent!, { width: 900, height: 300 });
  expect(r.instance.visible()).toEqual(items);
  await r.rerender({ inputs: { items: [] } });
  expect(r.instance.visible()).toEqual([]);
});

test('pagination stays bounded at both ends and when a filter removes records', async () => {
  const r = await render(NeuPaginationComponent, { inputs: { total: 32, pageSize: 10 } });
  const page = () => screen.getByRole('button', { name: 'Next page' }).parent!.parent!;
  await fireEvent.layout(page(), { width: 800, height: 90 });
  expect(r.instance.numbers()).toEqual([1, 2, 3, 4]);
  await press('Previous page');
  expect(r.instance.page()).toBe(1);
  await press('Next page');
  expect(r.instance.page()).toBe(2);
  await press('Previous page');
  expect(r.instance.page()).toBe(1);
  await press('Page 4');
  await press('Next page');
  expect(r.instance.page()).toBe(4);
  await r.rerender({ inputs: { total: 16 } });
  expect(r.instance.current()).toBe(2);
  await press('Previous page');
  expect(r.instance.page()).toBe(1);
  await r.rerender({ inputs: { total: 0 } });
  expect(r.instance.current()).toBe(0);
  expect(r.instance.numbers()).toEqual([]);
  expect(screen.getByText('No pages')).toBeDefined();
  await press('Next page');
  expect(r.instance.page()).toBe(1);
});

test('pagination limits buttons to available width even for large result sets', async () => {
  const r = await render(NeuPaginationComponent, { inputs: { total: 1000000, pageSize: 0, page: 600, maxVisible: 3 } });
  expect(r.instance.pageCount()).toBe(100000);
  expect(r.instance.numbers()).toEqual([600]);
  await fireEvent.layout(screen.getByRole('button', { name: 'Next page' }).parent!.parent!, { width: 960, height: 90 });
  expect(r.instance.numbers()).toEqual([599, 600, 601]);
  await r.rerender({ inputs: { page: -1, maxVisible: 1 } });
  expect(r.instance.numbers()).toEqual([1]);
  await r.rerender({ inputs: { total: Number.NaN } });
  expect(r.instance.pageCount()).toBe(0);
});

test('detail list shows only meaningful actions and reflows as width changes', async () => {
  const items = [{ id: 'seat', label: 'Seat', value: '14A', action: 'Locate' }, { id: 'gate', label: 'Gate', value: '' }];
  const r = await render(NeuDetailListComponent, { inputs: { items, emptyValue: 'TBC' } });
  const actions: string[] = [];
  r.instance.action.subscribe(item => actions.push(item.id));
  const view = () => screen.getByText('TBC').parent!.parent!;
  expect(screen.getAllByRole('button')).toHaveLength(1);
  await press('Locate Seat');
  expect(actions).toEqual(['seat']);
  await fireEvent.layout(view(), { width: 900, height: 160 });
  expect(r.instance.columnCount()).toBe(2);
  await fireEvent.layout(view(), { width: 300, height: 200 });
  expect(r.instance.columnCount()).toBe(1);
  await r.rerender({ inputs: { columns: 0, items: [] } });
  expect(r.instance.columnCount()).toBe(1);
});

test('palette matches accents, keywords and multiple terms while respecting disabled commands', async () => {
  const commands = [
    { id: 'open', label: 'Abrir álbum', detail: 'Fotos', keywords: ['buscar'] },
    { id: 'save', label: 'Guardar', disabled: true },
  ];
  const r = await render(NeuCommandPaletteComponent, { inputs: { commands } });
  const actions: string[] = [];
  r.instance.commandAction.subscribe(item => actions.push(item.id));
  await press('Guardar');
  expect(actions).toEqual([]);
  await r.rerender({ inputs: { query: '  BUSCAR  album  ' } });
  expect(r.instance.results()).toEqual([commands[0]]);
  await press('Abrir álbum');
  expect(actions).toEqual(['open']);
  await r.rerender({ inputs: { query: 'other' } });
  expect(screen.getByText('No commands found')).toBeDefined();
  await r.rerender({ inputs: { query: ' ' } });
  expect(r.instance.results()).toEqual(commands);
});
