import {
  describe, it, expect, vi,
} from 'vitest';
import { addTextFieldOnCanvas, capTextboxWidthToCanvas } from './canvas-helper';
import { createTextBox } from './fonts-helper';
import cases from './__fixtures__/add-text-widths.json';
import scaleCases from './__fixtures__/cap-scale-cases.json';

vi.mock('./fonts-helper', () => ({
  createTextBox: vi.fn(() => ({
    width: 300,
    set(key, value) {
      this[key] = value;
    },
    centerH: vi.fn(),
    centerV: vi.fn(),
  })),
}));

const fakeCanvas = (width) => ({
  width,
  add: vi.fn(),
  setActiveObject: vi.fn(),
  renderAll: vi.fn(),
});

describe('addTextFieldOnCanvas', () => {
  it.each(cases)('$name -> textbox width $expectedWidth', ({ canvasWidth, expectedWidth }) => {
    const canvas = fakeCanvas(canvasWidth);

    addTextFieldOnCanvas(canvas, 'Arial');

    const textBox = createTextBox.mock.results.at(-1).value;
    expect(textBox.width).toBe(expectedWidth);
  });
});

describe('capTextboxWidthToCanvas', () => {
  it.each(cases)('$name -> textbox width $expectedWidth', ({ canvasWidth, expectedWidth }) => {
    const textBox = { width: 300, set(key, value) { this[key] = value; } };

    capTextboxWidthToCanvas(textBox, fakeCanvas(canvasWidth));

    expect(textBox.width).toBe(expectedWidth);
  });
});

describe('capTextboxWidthToCanvas with path text', () => {
  it.each(scaleCases)('$name', ({
    path, scale, canvasWidth, expectedWidth, expectedScale,
  }) => {
    const textBox = {
      width: 300,
      path,
      scaleX: scale,
      scaleY: scale,
      set(key, value) { this[key] = value; },
    };

    capTextboxWidthToCanvas(textBox, fakeCanvas(canvasWidth));

    expect(textBox.width).toBe(expectedWidth);
    expect(textBox.scaleX).toBeCloseTo(expectedScale);
    expect(textBox.scaleY).toBeCloseTo(expectedScale);
  });
});
