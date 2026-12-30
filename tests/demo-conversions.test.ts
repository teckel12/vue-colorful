import { describe, expect, it } from 'vitest';
import { formatConversion } from '../demo/src/formatConversion';
import { formatColor } from '../src/color';

describe('demo conversion display', () => {
  it('rounds RGB and HSL/HSV channels without changing the conversion utilities', () => {
    const color = 'rgb(95.000068 55.999947 132.001353)';
    expect(formatConversion(color, 'rgb')).toBe('rgb(95 56 132)');
    expect(formatConversion('hsl(270.789 40.426% 36.863%)', 'hsl')).toBe('hsl(270.789 40.426% 36.863%)');
    expect(formatConversion('hsv(270.789 57.576232% 51.765236%)', 'hsv')).toBe('hsv(270.789 57.576% 51.765%)');
    expect(formatConversion('rgb(12.4999996 0 0)', 'rgb')).toBe('rgb(12 0 0)');
    expect(formatColor(color, 'rgb')).toBe(color);
  });

  it('uses picker precision for OK channels and opacity, preserving hex and P3 formatting', () => {
    const color = 'oklch(0.5123456 0.1234567 270.789456 / 0.45678)';
    expect(formatConversion(color, 'oklch')).toBe('oklch(0.51235 0.12346 270.789 / 0.457)');
    const lab = 'oklab(0.5123456 0.1234567 -0.0123456 / 0.45678)';
    expect(formatConversion(lab, 'oklab')).toBe('oklab(0.51235 0.12346 -0.01235 / 0.457)');
    expect(formatConversion(color, 'hex')).toBe(formatColor(color, 'hex'));
    expect(formatConversion(color, 'p3')).toBe(formatColor(color, 'p3'));
  });
});
