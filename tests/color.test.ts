import { describe, expect, it } from 'vitest';
import { convertColor, formatColor, parseColor, toRgba } from '../src/color';

const close = (actual: number, expected: number, digits = 5) => expect(actual).toBeCloseTo(expected, digits);

describe('color conversions', () => {
  it('parses short and long hex with alpha and serializes rounded alpha', () => {
    expect(formatColor('#f08c', 'hex')).toBe('#ff0088cc');
    const c = toRgba('#12345680');
    close(c.r, 0x12 / 255); close(c.g, 0x34 / 255); close(c.b, 0x56 / 255); close(c.a, 128 / 255);
    expect(formatColor(c, 'hex')).toBe('#12345680');
    expect(formatColor('#fff', 'hex')).toBe('#ffffff');
  });

  it('supports rgb, hsl and hsv object and string conversions', () => {
    expect(formatColor('rgb(100% 0% 50% / 25%)', 'hex')).toBe('#ff008040');
    expect(formatColor('rgba(255, 0, 0, .5)', 'hex')).toBe('#ff000080');
    expect(formatColor('hsl(120deg 100% 50%)', 'hex')).toBe('#00ff00');
    expect(formatColor('hsla(.5turn, 100%, 50%, .25)', 'hex')).toBe('#00ffff40');
    expect(formatColor('hsv(-120 100% 100%)', 'hex')).toBe('#0000ff');
    const hsl = convertColor({ type: 'hsv', h: 30, s: 100, v: 100 }, 'hsl');
    close(hsl.h, 30); close(hsl.s, 100); close(hsl.l, 50);
    const hsv = convertColor({ type: 'hsl', h: 30, s: 100, l: 50 }, 'hsv');
    close(hsv.h, 30); close(hsv.s, 100); close(hsv.v, 100);
    expect(convertColor('#808080', 'hsv').h).toBe(0);
  });

  it('matches known OKLab and OKLCH coordinates and round trips', () => {
    const red = convertColor('#f00', 'oklab');
    close(red.l, 0.627955, 5); close(red.a, 0.224863, 5); close(red.b, 0.125846, 5);
    const lch = convertColor('#f00', 'oklch');
    close(lch.c, 0.257683, 5); close(lch.h, 29.2339, 3);
    expect(formatColor(red, 'hex')).toBe('#ff0000');
    expect(formatColor(lch, 'hex')).toBe('#ff0000');
    expect(formatColor('oklch(62.7955% 0.257683 29.2339 / 50%)', 'hex')).toBe('#ff000080');
    expect(formatColor('oklab(0.627955 0.224863 0.125846)', 'hex')).toBe('#ff0000');
    expect(convertColor('#fff', 'oklch').h).toBe(0);
  });

  it('really converts display-p3 and preserves extended RGB until output', () => {
    const p3red = toRgba('color(display-p3 1 0 0 / .4)');
    close(p3red.r, 1.093066, 4); close(p3red.g, -0.226742, 4); close(p3red.b, -0.150135, 4);
    const restored = toRgba(p3red, 'display-p3');
    close(restored.r, 1); close(restored.g, 0); close(restored.b, 0); close(restored.a, .4);
    const srgbRedInP3 = toRgba('#f00', 'display-p3');
    close(srgbRedInP3.r, 0.91749, 4); close(srgbRedInP3.g, 0.20029, 4); close(srgbRedInP3.b, 0.13856, 4);
    expect(formatColor('color(display-p3 1 0 0)', 'hex')).toBe('#ff0000');
    expect(formatColor('#f00', 'p3')).not.toBe('color(display-p3 1 0 0)');
    const oklab = convertColor('color(display-p3 1 0 0)', 'oklab');
    expect(oklab.a).toBeGreaterThan(convertColor('#f00', 'oklab').a);
  });

  it('retains P3 gamut through edits using picker objects', () => {
    const original = 'color(display-p3 1 0.1 0 / 0.6)';
    for (const format of ['rgb', 'hsl', 'hsv'] as const) {
      const picker = format === 'rgb' ? convertColor(original, 'rgb', 'display-p3')
        : format === 'hsl' ? convertColor(original, 'hsl', 'display-p3')
          : convertColor(original, 'hsv', 'display-p3');
      expect(picker.space).toBe('display-p3');
      const restored = toRgba(picker, 'display-p3');
      close(restored.r, 1); close(restored.g, 0.1); close(restored.b, 0); close(restored.a, 0.6);
      expect(toRgba(picker).r).toBeGreaterThan(1);
    }
    const edited = convertColor(original, 'hsv', 'display-p3');
    edited.v = 90;
    const result = toRgba(edited, 'display-p3');
    close(result.r, 0.9); close(result.g, 0.09); close(result.b, 0);
    expect(toRgba(edited).b).toBeLessThan(0);
    const lab = convertColor(original, 'oklab');
    const back = toRgba(lab, 'display-p3');
    close(back.r, 1); close(back.g, 0.1); close(back.b, 0);
  });

  it('round trips supported serialized formats and transparency', () => {
    for (const format of ['rgb', 'hsl', 'hsv', 'oklab', 'oklch', 'p3'] as const) {
      const color = formatColor('#3698', format);
      const result = toRgba(color);
      const expected = toRgba('#3698');
      close(result.r, expected.r, 4); close(result.g, expected.g, 4); close(result.b, expected.b, 4); close(result.a, expected.a, 5);
    }
  });

  it('round trips OK objects for RGB gamut boundary colors', () => {
    for (const input of ['#000', '#fff', '#f00', '#0f0', '#00f', 'color(display-p3 1 1 1)']) {
      for (const format of ['oklab', 'oklch'] as const) {
        const output = convertColor(input, format);
        const expected = toRgba(input);
        const actual = toRgba(output);
        close(actual.r, expected.r, 4); close(actual.g, expected.g, 4); close(actual.b, expected.b, 4);
      }
    }
  });

  it('retains extended-lightness colors through OK conversions', () => {
    const extended = { type: 'rgba', space: 'srgb', r: 2, g: 2, b: 2, a: 1 } as const;
    for (const format of ['oklab', 'oklch'] as const) {
      const object = format === 'oklab' ? convertColor(extended, 'oklab') : convertColor(extended, 'oklch');
      expect(object.l).toBeGreaterThan(1);
      close(toRgba(object).r, 2, 4);
      close(toRgba(formatColor(extended, format)).r, 2, 4);
    }
  });

  it('rejects invalid syntax, non-finite values, and out-of-range components', () => {
    for (const input of ['', 'red', '#12', '#ggg', 'rgb(1 2)', 'rgb(1, 2 3)', 'rgb(1, 2, 3 / .5)', 'hsl(10 1 2)', 'rgb(256 0 0)', 'rgb(0 0 0 / 101%)', 'oklch(.5 -1 0)', 'color(rec2020 0 0 0)', 'rgb(NaN 0 0)', 'rgb(0 0 0) trailing']) {
      expect(() => toRgba(input), input).toThrow();
    }
    expect(() => toRgba({ type: 'rgb', r: NaN, g: 0, b: 0 })).toThrow(TypeError);
    expect(() => toRgba({ type: 'hsv', h: 0, s: 101, v: 1 })).toThrow(RangeError);
    expect(() => toRgba({ type: 'rgba', r: 0, g: 0, b: 0, a: -1, space: 'srgb' })).toThrow(RangeError);
    expect(() => parseColor('rgb(1 2 3 / 0.1 0.2)')).toThrow();
  });

  it('handles angle units, black and white, and normalized RGBA output', () => {
    expect(formatColor('hsl(3.141592653589793rad 100% 50%)', 'hex')).toBe('#00ffff');
    expect(formatColor('hsv(200grad 100% 100%)', 'hex')).toBe('#00ffff');
    expect(formatColor('hsl(12 100% 0%)', 'hex')).toBe('#000000');
    expect(convertColor('#000', 'hsl').s).toBe(0);
    expect(convertColor('#fff', 'hsl').s).toBe(0);
    expect(convertColor('#123456', 'rgba')).toEqual(toRgba('#123456'));
  });

  it('rejects malformed function syntax and unsupported runtime values', () => {
    for (const input of ['foo(1 2 3)', 'rgb(0 0 0 /)', 'rgb(0 0 0 / 1 / 1)', 'hsl(10% 100% 50%)', 'rgb(2deg 0 0)']) {
      expect(() => parseColor(input), input).toThrow(TypeError);
    }
    expect(() => {
      // @ts-expect-error Verify callers from JavaScript receive an explicit error.
      parseColor(null);
    }).toThrow(TypeError);
    expect(() => {
      // @ts-expect-error Verify callers from JavaScript receive an explicit error.
      toRgba(null);
    }).toThrow(TypeError);
    expect(() => {
      // @ts-expect-error Verify callers from JavaScript receive an explicit error.
      toRgba({ type: 'unknown' });
    }).toThrow(TypeError);
    expect(() => {
      // @ts-expect-error Verify callers from JavaScript receive an explicit error.
      toRgba('#fff', 'invalid');
    }).toThrow(TypeError);
    expect(() => {
      // @ts-expect-error Verify callers from JavaScript receive an explicit error.
      convertColor('#fff', 'invalid');
    }).toThrow(TypeError);
    expect(() => {
      // @ts-expect-error Verify callers from JavaScript receive an explicit error.
      formatColor('#fff', 'invalid');
    }).toThrow(TypeError);
  });
});
