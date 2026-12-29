import { readFileSync } from 'node:fs';
import { parseTemplate, TmplAstElement } from '@angular/compiler';
import { expect, test } from 'vitest';

test('resizing an expanded tree cannot replay an intermediate popup opacity', () => {
  // Fabric can replay a cached style when contentSizeChange updates height.
  // Keep the fade on the fixed modal root and geometry on the bounded popup.
  const source = readFileSync(new URL('./foundation/anchored-overlay.ts', import.meta.url), 'utf8');
  const template = source.split('template: `')[1].split('`')[0];
  const result = parseTemplate(template, 'anchored-overlay.ts');
  expect(result.errors).toBeNull();
  const modal = result.nodes[0] as TmplAstElement;
  const root = modal.children.find(node => node instanceof TmplAstElement) as TmplAstElement;
  const popup = root.children.find(node =>
    node instanceof TmplAstElement && node.attributes.some(a => a.value === 'overlay-popup')
  ) as TmplAstElement;
  expect(popup.inputs.map(i => i.name)).toContain('height');
  expect(root.inputs.map(i => i.name)).toContain('animatedStyle');
  expect(popup.inputs.map(i => i.name)).not.toContain('animatedStyle');
});
