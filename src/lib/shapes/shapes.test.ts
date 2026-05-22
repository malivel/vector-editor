import { test, expect } from 'vitest';
import { Rect } from './Rect';
import { Line } from './Line';
import { Oval } from './Oval';

test('Rect: hitTest внутри и снаружи', () => {
  const r = new Rect({ id: 'r1', w: 100, h: 50 });
  expect(r.hitTest(0, 0)).toBe(true);
  expect(r.hitTest(49, 24)).toBe(true);
  expect(r.hitTest(51, 0)).toBe(false);
  expect(r.hitTest(0, 26)).toBe(false);
});

test('Rect: вычисление границ', () => {
  const r = new Rect({ id: 'r1', w: 100, h: 50 });
  const b = r.getBounds();
  expect(b.minX).toBeCloseTo(-50);
  expect(b.maxX).toBeCloseTo(50);
  expect(b.minY).toBeCloseTo(-25);
  expect(b.maxY).toBeCloseTo(25);
});

test('Line: hitTest рядом с отрезком', () => {
  const l = new Line({ id: 'l1', x1: 0, y1: 0, x2: 100, y2: 0, strokeWidth: 4 });
  expect(l.hitTest(50, 0)).toBe(true);
  expect(l.hitTest(50, 1)).toBe(true);  
  expect(l.hitTest(50, 3)).toBe(false); 
});

test('Oval: уравнение эллипса', () => {
  const o = new Oval({ id: 'o1', rx: 100, ry: 50 });
  expect(o.hitTest(0, 0)).toBe(true);
  expect(o.hitTest(50, 24)).toBe(true);
  expect(o.hitTest(101, 0)).toBe(false);
  expect(o.hitTest(0, 51)).toBe(false);
});