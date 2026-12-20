import {
  describe, it, expect, vi,
} from 'vitest';
import { pullTextboxInsideCanvas } from './canvas-helper';
import { canvas, position, cases } from './__fixtures__/pull-inside-cases.json';

const fakeTextBox = (rect, group) => ({
  ...position,
  group: group && { calcTransformMatrix: () => group },
  getBoundingRect: () => rect,
  set: vi.fn(),
  setCoords: vi.fn(),
});

describe('pullTextboxInsideCanvas', () => {
  it.each(cases)('$name', ({ rect, shift, group }) => {
    const textBox = fakeTextBox(rect, group);

    pullTextboxInsideCanvas(textBox, canvas);

    if (shift) {
      expect(textBox.set).toHaveBeenCalledWith({ left: position.left + shift.x, top: position.top + shift.y });
    } else {
      expect(textBox.set).not.toHaveBeenCalled();
    }
  });
});
