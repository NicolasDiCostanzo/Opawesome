import {
  describe, it, expect, vi, beforeEach,
} from 'vitest';
import { nextTick, reactive } from 'vue';
import { fabric } from 'fabric';
import useCenterPartLogic from './useCenterPartLogic';
import { capTextboxWidthToCanvas, clampTextboxCenterToCanvas, pullTextboxInsideCanvas } from '../helpers/canvas-helper';
import { setTextFont } from '../helpers/fonts-helper';

const handlers = {};

vi.mock('fabric', () => ({
  fabric: {
    Canvas: vi.fn(function FakeCanvas() {
      this.on = (event, callback) => {
        handlers[event] = callback;
      };
      this.renderAll = vi.fn();
    }),
  },
}));
vi.mock('../helpers/fonts-helper', () => ({ loadCustomFonts: vi.fn(), setTextFont: vi.fn() }));
vi.mock('../helpers/canvas-helper', async (importOriginal) => ({
  ...(await importOriginal()),
  clampTextboxCenterToCanvas: vi.fn(),
  capTextboxWidthToCanvas: vi.fn(),
  pullTextboxInsideCanvas: vi.fn(),
}));

describe('initCanvas', () => {
  it.each(['object:moving', 'object:scaling', 'object:resizing'])('%s -> clamps the target textbox to the canvas', (event) => {
    useCenterPartLogic({}, vi.fn()).initCanvas();
    const canvas = fabric.Canvas.mock.instances.at(-1);
    const target = {};

    handlers[event]({ target });

    expect(clampTextboxCenterToCanvas).toHaveBeenCalledWith(target, canvas);
  });
});

const fakeTextBox = (center) => ({
  type: 'textbox',
  fontName: 'Arial',
  getCenterPoint: () => center,
  setPositionByOrigin: vi.fn(),
  setCoords: vi.fn(),
});

describe('font change', () => {
  beforeEach(() => vi.clearAllMocks());

  it('selected textbox -> font applied then width capped to the canvas', async () => {
    const props = reactive({ font: null, selectedImageUrl: '' });
    useCenterPartLogic(props, vi.fn()).initCanvas();
    const canvas = fabric.Canvas.mock.instances.at(-1);
    const textBox = fakeTextBox({ x: 100, y: 50 });
    handlers['selection:created']({ selected: [textBox] });

    props.font = 'Impact';
    await nextTick();

    expect(setTextFont).toHaveBeenCalledWith(textBox, 'Impact');
    expect(capTextboxWidthToCanvas).toHaveBeenCalledWith(textBox, canvas);
    expect(setTextFont.mock.invocationCallOrder.at(-1)).toBeLessThan(capTextboxWidthToCanvas.mock.invocationCallOrder.at(-1));
  });

  it('selected textbox already using the font -> left untouched', async () => {
    const props = reactive({ font: null, selectedImageUrl: '' });
    useCenterPartLogic(props, vi.fn()).initCanvas();
    handlers['selection:created']({ selected: [fakeTextBox({ x: 100, y: 50 })] });

    props.font = 'Arial';
    await nextTick();

    expect(setTextFont).not.toHaveBeenCalled();
    expect(capTextboxWidthToCanvas).not.toHaveBeenCalled();
    expect(pullTextboxInsideCanvas).not.toHaveBeenCalled();
  });

  it('selected textbox -> center restored after the font and width changes', async () => {
    const props = reactive({ font: null, selectedImageUrl: '' });
    useCenterPartLogic(props, vi.fn()).initCanvas();
    const center = { x: 100, y: 50 };
    const textBox = fakeTextBox(center);
    handlers['selection:created']({ selected: [textBox] });

    props.font = 'Impact';
    await nextTick();

    expect(textBox.setPositionByOrigin).toHaveBeenCalledWith(center, 'center', 'center');
    const restoredAt = textBox.setPositionByOrigin.mock.invocationCallOrder[0];
    expect(setTextFont.mock.invocationCallOrder.at(-1)).toBeLessThan(restoredAt);
    expect(capTextboxWidthToCanvas.mock.invocationCallOrder.at(-1)).toBeLessThan(restoredAt);
  });
  it('selected textbox -> pulled inside the canvas after its center is restored', async () => {
    const props = reactive({ font: null, selectedImageUrl: '' });
    useCenterPartLogic(props, vi.fn()).initCanvas();
    const canvas = fabric.Canvas.mock.instances.at(-1);
    const textBox = fakeTextBox({ x: 100, y: 50 });
    handlers['selection:created']({ selected: [textBox] });

    props.font = 'Impact';
    await nextTick();

    expect(pullTextboxInsideCanvas).toHaveBeenCalledWith(textBox, canvas);
    const pulledAt = pullTextboxInsideCanvas.mock.invocationCallOrder.at(-1);
    expect(textBox.setPositionByOrigin.mock.invocationCallOrder[0]).toBeLessThan(pulledAt);
  });
});
