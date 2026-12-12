import { cleanup, fireEvent, render, screen, userEvent } from '@ng-native/testing';
import { afterEach, expect, test, vi } from 'vitest';
import { NeuCalendarComponent } from './calendar/calendar.ts';
import { bounded, stepBounded } from './foundation/mobile.ts';
import { NeuInputOtpComponent } from './input-otp/input-otp.ts';
import { NeuNumberInputComponent } from './number-input/number-input.ts';
import { NeuSliderComponent } from './slider/slider.ts';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

test.each(['123-456', '123 456', '12345678'])('OTP normalizes the entire input %s before limiting digits', async (value) => {
  const completed = vi.fn();
  const r = await render(NeuInputOtpComponent, { inputs: { label: 'Code' }, on: { completed } });
  const field = screen.getByLabelText('Code');
  expect(field.props.maxLength).toBeUndefined();
  await fireEvent.changeText(field, value);
  expect(r.instance.value()).toBe('123456');
  expect(completed).toHaveBeenCalledExactlyOnceWith('123456');
  await fireEvent.changeText(field, '1234560');
  expect(completed).toHaveBeenCalledTimes(1);
});

test('the slider reaches both endpoints through actions and a gesture', async () => {
  const { instance } = await render(NeuSliderComponent, { inputs: { label: 'Volume', min: 0, max: 10, step: 3, value: 6 } });
  const control = instance as unknown as { layout(event: unknown): void; drag(event: unknown): void; adjust(event: unknown): void };
  control.layout({ nativeEvent: { layout: { width: 200 } } });
  control.drag({ nativeEvent: { locationX: 188 } });
  expect(instance.value()).toBe(10);
  control.adjust({ nativeEvent: { actionName: 'decrement' } });
  expect(instance.value()).toBe(9);
  control.adjust({ nativeEvent: { actionName: 'setMaximum' } });
  expect(instance.value()).toBe(10);
  control.adjust({ nativeEvent: { actionName: 'setMinimum' } });
  expect(instance.value()).toBe(0);
});

test('number input steps to the adjacent values on its way down and back up', async () => {
  const r = await render(NeuNumberInputComponent, { inputs: { label: 'Quantity', min: 0, max: 10, step: 3, value: 10 } });
  const u = userEvent.setup();
  for (const value of [9, 6, 3, 0]) {
    await u.press(screen.getByRole('button', { name: 'Decrease Quantity' }));
    expect(r.instance.value()).toBe(value);
  }
  for (const value of [3, 6, 9, 10]) {
    await u.press(screen.getByRole('button', { name: 'Increase Quantity' }));
    expect(r.instance.value()).toBe(value);
  }
  await fireEvent.changeText(screen.getByLabelText('Quantity'), '10');
  expect(r.instance.value()).toBe(10);
});

test('numeric steps preserve decimal endpoints and existing off-grid stepping', () => {
  expect(bounded(0.94, 0, 0.95, 0.3)).toBe(0.95);
  expect(stepBounded(0.95, 0, 0.95, 0.3, -1)).toBe(0.9);
  expect(stepBounded(0.6, 0, 0.95, 0.3, 1)).toBe(0.9);
  expect(stepBounded(5, 0, 10, 2, 1)).toBe(8);
  expect(stepBounded(0.95, 0, 0.95, 0.3, 1)).toBe(0.95);
});

test.each([
  ['Europe/Madrid', '2027-01-01T00:30:00+01:00', '2027-01'],
  ['America/Los_Angeles', '2026-12-31T23:30:00-08:00', '2026-12'],
])('the initial calendar month follows the local date in %s', async (zone, instant, month) => {
  vi.stubEnv('TZ', zone);
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(instant));
  const { instance } = await render(NeuCalendarComponent, { inputs: { label: 'Date' } });
  expect(instance.month()).toBe(month);
});
