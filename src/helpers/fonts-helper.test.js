import {
  describe, it, expect, vi, beforeAll,
} from 'vitest';
import { createTextBox, setTextFont } from './fonts-helper';
import { DEFAULT_TEXTBOX_TEXT } from '../constants/labels';
import { charWidths, cases } from './__fixtures__/fit-text-cases.json';

beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
    const ctx = {
      font: '',
      measureText(text) {
        const family = Object.keys(charWidths).find((name) => ctx.font.includes(name));
        return { width: text.length * charWidths[family || 'default'] };
      },
      save: vi.fn(),
      restore: vi.fn(),
    };
    return ctx;
  });
});

describe('text box fitting', () => {
  it('new text box -> width equals the measured default text', () => {
    const textBox = createTextBox('Comic sans ms');

    expect(textBox.width).toBe(DEFAULT_TEXTBOX_TEXT.length * charWidths.default);
  });

  it.each(cases)('font change, $name -> width $expectedWidth', ({ text, font, expectedWidth }) => {
    const textBox = createTextBox('Comic sans ms');
    textBox.set('text', text);

    setTextFont(textBox, font);

    expect(textBox.width).toBe(expectedWidth);
  });
});
