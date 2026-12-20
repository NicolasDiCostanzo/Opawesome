import {
  describe, it, expect, vi, beforeAll,
} from 'vitest';
import { fabric } from 'fabric';
import { capTextboxWidthToCanvas } from './canvas-helper';
import { canvasWidth, charWidth, cases } from './__fixtures__/cap-wrap-cases.json';

beforeAll(() => {
  vi.spyOn(fabric.Text.prototype, '_measureChar').mockReturnValue({ width: charWidth, kernedWidth: charWidth });
});

describe('capTextboxWidthToCanvas with a real fabric textbox', () => {
  it.each(cases)('$name', ({
    text, startsSplit, expectedWidth, expectedSplit,
  }) => {
    const textBox = new fabric.Textbox(text, { width: 300, splitByGrapheme: startsSplit });

    capTextboxWidthToCanvas(textBox, { width: canvasWidth });

    expect(textBox.width).toBe(expectedWidth);
    expect(textBox.splitByGrapheme).toBe(expectedSplit);
  });
});
