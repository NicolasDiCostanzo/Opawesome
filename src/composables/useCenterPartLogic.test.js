import {
  describe, it, expect, vi,
} from 'vitest';
import { fabric } from 'fabric';
import useCenterPartLogic from './useCenterPartLogic';
import { clampTextboxCenterToCanvas } from '../helpers/canvas-helper';

const handlers = {};

vi.mock('fabric', () => ({
  fabric: {
    Canvas: vi.fn(function FakeCanvas() {
      this.on = (event, callback) => {
        handlers[event] = callback;
      };
    }),
  },
}));
vi.mock('../helpers/fonts-helper', () => ({ loadCustomFonts: vi.fn(), setTextFont: vi.fn() }));
vi.mock('../helpers/canvas-helper', async (importOriginal) => ({
  ...(await importOriginal()),
  clampTextboxCenterToCanvas: vi.fn(),
}));

describe('initCanvas', () => {
  it.each(['object:moving', 'object:scaling'])('%s -> clamps the target textbox to the canvas', (event) => {
    useCenterPartLogic({}, vi.fn()).initCanvas();
    const canvas = fabric.Canvas.mock.instances.at(-1);
    const target = {};

    handlers[event]({ target });

    expect(clampTextboxCenterToCanvas).toHaveBeenCalledWith(target, canvas);
  });
});
