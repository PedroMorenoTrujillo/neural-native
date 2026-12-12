# Adaptive components

Use stable, unique string IDs for rows, events, cards, columns and dashboard tiles. Layout responds to the width of the containing native view, including when a tablet window is resized. Wrap a tall screen in a single scroll view.

## Table

Import `NeuTableComponent` and `NeuTableColumn` from `@neural-ui/native/table`. Use a numeric value for sorting and a separate formatter for presentation. The query searches displayed text. The component switches to labeled rows when columns do not fit. Sort buttons keep a minimum touch area of 48 × 48 logical pixels and wrap when necessary. It renders all supplied rows, so pass a bounded page or use Virtual List for long feeds.

```ts
type Order = { id: string; client: string; total: number };

const columns: NeuTableColumn<Order>[] = [
  { key: 'client', label: 'Client', value: row => row.client },
  {
    key: 'total', label: 'Total', align: 'end',
    value: row => row.total, format: row => '$' + row.total.toFixed(2),
  },
];
```

```html
<neu-table [rows]="orders" [columns]="columns" [query]="search()"
  [(sort)]="sort" [(selection)]="selectedId" />
```

## Scheduler

Import `NeuSchedulerComponent` from `@neural-ui/native/scheduler`. Supply local calendar dates as YYYY-MM-DD and same-day times as HH:mm. The host app owns timezone conversion, recurring events and editing. Show overnight events separately. Invalid times and entries ending at or before their start are omitted.

The default view shows one day's schedule on narrow screens and the week at 680 logical pixels or more. Set `view="day"` or `view="week"` to override. Changing days using the date strip clears the selected event. Below 320 logical pixels of available width, the date strip wraps to keep each day at least 44 logical pixels wide.

```html
<neu-scheduler [events]="events" [(date)]="date" [(selection)]="eventId"
  locale="es" previousLabel="Semana anterior" nextLabel="Semana siguiente"
  emptyLabel="Sin citas" />
```

## Kanban

Import `NeuKanbanComponent` from `@neural-ui/native/kanban`. Each card's `column` identifies its lane. Users select a card and choose a destination. The optional column `limit` prevents moving cards into a full lane. A successful move emits a new array and a `cardMove` with `id`, `from` and `to`. On narrow layouts, the board follows the moved card to its destination.

```html
<neu-kanban [columns]="lanes" [(cards)]="cards" [(current)]="lane"
  (cardMove)="saveMove($event)" />
```

## Dashboard Grid

Import both `NeuDashboardGridComponent` and `NeuDashboardTileDirective` from `@neural-ui/native/dashboard-grid`. Supply a template for each tile. Set `[framed]="false"` when the content provides its own title and surface. The label still names the movement controls. The app can persist the array of tile IDs emitted by `orderChange`.

```html
<neu-dashboard-grid [(order)]="order" [editing]="editing()">
  <ng-template neuDashboardTile="sales" label="Sales" [span]="2">
    <text>{{ sales() }}</text>
  </ng-template>
  <ng-template neuDashboardTile="visits" label="Visits">
    <text>{{ visits() }}</text>
  </ng-template>
</neu-dashboard-grid>
```

## Breadcrumb

Import `NeuBreadcrumbComponent` from `@neural-ui/native/breadcrumb`. Pass the current location as the last item. A press on an enabled parent emits the item, leaving routing to the application. Long paths collapse to the two most recent levels below 560 logical pixels. The user can expand the full path.

```html
<neu-breadcrumb [items]="path" (selected)="navigate($event)" />
```

## Pagination

Import `NeuPaginationComponent` from `@neural-ui/native/pagination`. Page numbers start at one. Supply the record count through `total` and the number of records per page through `pageSize`. The control fits the numbered buttons to its width and caps them at `maxVisible`. An empty result disables both arrows. Reset the application's page to one when changing filters. Clamping the visible page after a data change does not emit a navigation event.

```html
<neu-pagination [total]="total()" [pageSize]="10" [(page)]="page" />
```

## Detail List

Import `NeuDetailListComponent` from `@neural-ui/native/detail-list`. Each item has a unique `id`, a `label` and a string `value`. Supply `action` on an item to add a button for that field. Use `columns` to limit the number of fields in a row.

```html
<neu-detail-list [items]="booking" [columns]="3" (action)="showDetails($event)" />
```

## Command Palette

Import `NeuCommandPaletteComponent` from `@neural-ui/native/command-palette`. Provide commands with an `id`, a `label` and optional `detail`, `keywords` or `disabled`. A search matches every word across these fields, ignoring case and accents. The palette runs inline. The application owns shortcuts, dismissal and command execution. A surrounding scroll view with `keyboardShouldPersistTaps="handled"` lets users select a command while typing.

```html
<neu-command-palette [commands]="commands" [(query)]="query"
  (commandAction)="execute($event)" />
```
