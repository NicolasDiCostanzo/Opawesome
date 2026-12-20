import {
  describe, it, expect, vi,
} from 'vitest';
import { clampTextboxCenterToCanvas } from './canvas-helper';
import { canvas, cases } from './__fixtures__/clamp-center-cases.json';

const fakeTextBox = (center) => ({
  getCenterPoint: () => center,
  setPositionByOrigin: vi.fn(),
  setCoords: vi.fn(),
});

describe('clampTextboxCenterToCanvas', () => {
  it.each(cases)('$name', ({ center, expected }) => {
    const textBox = fakeTextBox(center);

    clampTextboxCenterToCanvas(textBox, canvas);

    if (expected) {
      expect(textBox.setPositionByOrigin).toHaveBeenCalledWith(expected, 'center', 'center');
    } else {
      expect(textBox.setPositionByOrigin).not.toHaveBeenCalled();
    }
  });
});
