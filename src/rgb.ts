export type RgbChannels = [number, number, number];

export function hsvRgb(h: number, s: number, v: number): RgbChannels {
  const wrappedHue = ((h % 360) + 360) % 360;
  const f = (n: number): number => {
    const k = (n + wrappedHue / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [f(5), f(3), f(1)];
}

export function rgbHsv([r, g, b]: RgbChannels): RgbChannels {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d !== 0) h = max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [((h * 60 % 360) + 360) % 360, max === 0 ? 0 : d / max, max];
}
