import { cleanup, fireEvent, render, screen, userEvent } from '@ng-native/testing';
import { afterEach, expect, test } from 'vitest';
import { NeuAutocompleteComponent } from './autocomplete/autocomplete.ts';
import { NeuCalendarComponent } from './calendar/calendar.ts';
import { NeuInputTagsComponent } from './input-tags/input-tags.ts';
import { NeuNumberInputComponent } from './number-input/number-input.ts';
import { NeuDateInputComponent } from './date-input/date-input.ts';

import { NeuPasswordComponent } from './password/password.ts';
import { NeuInlineEditorComponent } from './inline-editor/inline-editor.ts';

afterEach(cleanup);

test('empty calendar stays navigable when limits move across decades', async () => {
  const r = await render(NeuCalendarComponent, {
    inputs: { label: 'Date', month: '2026-10', min: '2050-05-01', max: '2050-05-31' },
  });
  expect(r.instance.month()).toBe('2050-05');
  const user = userEvent.setup();
  await user.press(screen.getByRole('button', { name: '2050' }));
  await r.rerender({ inputs: { min: '1997-04-03', max: '1997-04-03' } });
  expect(r.instance.month()).toBe('1997-04');
  expect(r.instance.value()).toBe('');
  await user.press(screen.getAllByRole('button', { name: '1997' }).at(-1)!);
  await user.press(screen.getAllByRole('button', { name: 'April' }).at(-1)!);
  await user.press(screen.getByRole('button', { name: '1997-04-03' }));
  expect(r.instance.value()).toBe('1997-04-03');
});

test('selection from the parent supersedes an unfinished autocomplete query', async () => {
  const r = await render(NeuAutocompleteComponent, {
    inputs: { label: 'Team', options: [{ id: 'dev', label: 'Engineering' }], minLength: 2 },
  });
  await fireEvent.changeText(screen.getByLabelText('Team'), 'E');
  expect(screen.queryByText('No matches')).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('Team'), 'Eng');
  expect(screen.getByRole('radio', { name: 'Engineering' })).toBeTruthy();
  await r.rerender({ inputs: { value: 'design' } });
  expect(screen.queryByRole('radio')).toBeNull();
  await r.rerender({ inputs: { options: [{ id: 'design', label: 'Design' }] } });
  expect(screen.getByLabelText('Team').props['text']).toBe('Design');
  await r.rerender({ inputs: { value: '' } });
  expect(screen.getByLabelText('Team').props['text']).toBe('');
});

test('tag errors are localized and disappear on edit or removal', async () => {
  const r = await render(NeuInputTagsComponent, {
    inputs: { label: 'Tags', value: ['Angular'], duplicateLabel: 'Duplicada' },
  });
  const user = userEvent.setup();
  const addDuplicate = async () => {
    await fireEvent.changeText(screen.getByLabelText('Tags'), 'Angular');
    await user.press(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByText('Duplicada: Angular')).toBeTruthy();
  };
  await addDuplicate();
  await fireEvent.changeText(screen.getByLabelText('Tags'), 'Rust');
  expect(screen.queryByRole('alert')).toBeNull();
  await addDuplicate();
  await user.press(screen.getByRole('button', { name: 'Remove Angular' }));
  expect(screen.queryByRole('alert')).toBeNull();
  expect(r.instance.value()).toEqual([]);
});

test('date field exposes the localized requirement and prioritizes errors', async () => {
  const r = await render(NeuDateInputComponent, {
    inputs: { label: 'Date', hint: 'Choose a day', required: true, requiredLabel: 'Obligatorio' },
  });
  expect(screen.getByText('Choose a day')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Date' }).props['accessibilityHint']).toBe('Obligatorio. Choose a day');
  await r.rerender({ inputs: { invalid: true, error: 'Invalid date' } });
  expect(screen.queryByText('Choose a day')).toBeNull();
  expect(screen.getByRole('button', { name: 'Date' }).props['accessibilityHint']).toBe('Obligatorio. Invalid date');
});

test('numeric edits only commit decimal notation', async () => {
  const r = await render(NeuNumberInputComponent, { inputs: { label: 'Amount', value: 4, step: 0.5 } });
  for (const text of ['0xA', '0b11', '1e1', '0o7', '1.2,3']) {
    await fireEvent.changeText(screen.getByLabelText('Amount'), text);
    expect(r.instance.value()).toBe(4);
  }
  await fireEvent.changeText(screen.getByLabelText('Amount'), '2,5');
  expect(r.instance.value()).toBe(2.5);
});

test('password displays help until an active error replaces it', async () => {
  const r = await render(NeuPasswordComponent, { inputs: { label: 'Secret', hint: 'Use letters', error: 'Try again' } });
  expect(screen.getByText('Use letters')).toBeTruthy();
  await r.rerender({ inputs: { invalid: true } });
  expect(screen.getByRole('alert')).toBeTruthy();
  expect(screen.getByText('Try again')).toBeTruthy();
  expect(screen.queryByText('Use letters')).toBeNull();
  await r.rerender({ inputs: { invalid: false } });
  expect(screen.getByText('Use letters')).toBeTruthy();
});

test('inline editor retains field feedback across read and edit modes', async () => {
  const r = await render(NeuInlineEditorComponent, { inputs: { label: 'Alias', hint: 'Use letters', error: 'Try again' } });
  const user = userEvent.setup();
  const button = screen.getByRole('button', { name: 'Alias' });
  expect(button.props['accessibilityHint']).toBe('Use letters');
  expect(screen.getByText('Use letters')).toBeTruthy();
  await user.press(button);
  expect(screen.getByText('Use letters')).toBeTruthy();
  await r.rerender({ inputs: { invalid: true } });
  expect(screen.queryByText('Use letters')).toBeNull();
  expect(screen.getByText('Try again')).toBeTruthy();
  expect(screen.getByLabelText('Alias').props['accessibilityHint']).toBe('Try again');
  await user.press(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByRole('button', { name: 'Alias' }).props['accessibilityHint']).toBe('Try again');
  expect(screen.getByRole('alert')).toBeTruthy();
});
