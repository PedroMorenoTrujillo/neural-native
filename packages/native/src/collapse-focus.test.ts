import { Component, signal } from '@angular/core';
import { TextInput } from '@ng-native/components';
import { HostEngine } from '@ng-native/fabric';
import { cleanup, render, screen, settle } from '@ng-native/testing';
import { afterEach, expect, test, vi } from 'vitest';
import { NEU_LIGHT_TOKENS, NEU_THEME } from './foundation/index.ts';
import { NeuPanelComponent } from './panel/panel.ts';

afterEach(cleanup);

@Component({
  selector: 'test-panel-focus',
  imports: [NeuPanelComponent, TextInput],
  template: `<text-input accessibilityLabel="Outside" />
    <neu-panel title="Editor" [collapsed]="closed()">
      <text-input accessibilityLabel="Inside" (blur)="blurred.set(true)" />
    </neu-panel>`,
})
class PanelFocusHost {
  readonly closed = signal(false);
  readonly blurred = signal(false);
}

const noMotion = {
  provide: NEU_THEME,
  useValue: signal({ ...NEU_LIGHT_TOKENS, duration: 0 }),
};

test('a zero-duration panel receives native blur after the close commit', async () => {
  const r = await render(PanelFocusHost, { providers: [noMotion] });
  const field = screen.getByLabelText('Inside');
  r.fabric.emit(field, 'topFocus', {});
  await settle();
  const engine = r.componentRef.injector.get(HostEngine);
  expect(engine.focusedField).not.toBeNull();
  r.instance.closed.set(true);
  await r.detectChanges();
  expect(screen.queryByLabelText('Inside')).toBeNull();
  r.fabric.emit(field, 'topBlur', {});
  await settle();
  expect(r.instance.blurred()).toBe(true);
});

test('closing a panel does not blur a field outside its content', async () => {
  const r = await render(PanelFocusHost, { providers: [noMotion] });
  const field = screen.getByLabelText('Outside');
  r.fabric.emit(field, 'topFocus', {});
  await settle();
  const engine = r.componentRef.injector.get(HostEngine);
  const command = vi.spyOn(engine, 'dispatchCommand');
  r.instance.closed.set(true);
  await r.detectChanges();
  expect(command.mock.calls.some(([, name]) => name === 'blur')).toBe(false);
});
