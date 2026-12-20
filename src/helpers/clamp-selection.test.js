import { describe, it, expect } from 'vitest';
import { clampTextboxCenterToCanvas } from './canvas-helper';
import { canvas, cases } from './__fixtures__/clamp-selection-cases.json';

const fakeMember = (center) => ({
  type: 'textbox',
  center: { ...center },
  getCenterPoint() { return { ...this.center }; },
  setPositionByOrigin(point) { this.center = { x: point.x, y: point.y }; },
  setCoords() {},
});

const fakeSelection = ({ left, top }, members) => ({
  type: 'activeSelection',
  left,
  top,
  getObjects: () => members,
  calcTransformMatrix() { return [1, 0, 0, 1, this.left, this.top]; },
  set(values) { Object.assign(this, values); },
  setCoords() {},
});

describe('clampTextboxCenterToCanvas on a multi-selection', () => {
  it.each(cases)('$name', ({ group, members, expected }) => {
    const textBoxes = members.map(fakeMember);
    const selection = fakeSelection(group, textBoxes);

    clampTextboxCenterToCanvas(selection, canvas);

    const canvasCenters = textBoxes.map((textBox) => ({
      x: textBox.center.x + selection.left,
      y: textBox.center.y + selection.top,
    }));
    expect(canvasCenters).toEqual(expected);
  });
});
