import { hsvRgb, rgbHsv } from './rgb';
import { parseHex, serializeHex } from './hex';

/**
 * Color conversion without runtime dependencies.
 *
 * RGB channels use 0..255; HSL/HSV saturation, lightness and value use
 * 0..100; hue is in degrees (wrapped to 0..360); OKLab/OKLCH lightness is
 * nominally 0..1 (extended values are accepted) and alpha is 0..1. OKLab a/b
 * and OKLCH chroma use CSS units.
 * RGBA channels are gamma-encoded in the indicated RGB space. They may lie
 * outside 0..1 after conversion, preserving out-of-gamut colors. RGB, HEX,
 * HSL, HSV and P3 output clips channels to the destination gamut; OKLab and
 * OKLCH output does not. Alpha is never gamut mapped.
 *
 * To retain P3 colors while editing, keep RGBA in display-p3 and call
 * convertColor(value, 'hsv' | 'hsl' | 'rgb', 'display-p3') for picker
 * controls. The returned object carries its space; edit its channels and pass
 * it back to toRgba(value, 'display-p3'). HSL/HSV objects in display-p3 are
 * picker coordinates, not CSS hsl()/hsv() colors. Converting to an sRGB
 * RGB/HSL/HSV object or serializing as hex/rgb/hsl/hsv clips P3-only colors.
 * OKLab and OKLCH edits preserve P3 gamut without selecting an RGB space.
 *
 * Supported strings: #rgb[a], #rrggbb[aa], rgb[a](), hsl[a](), hsv[a](),
 * oklab(), oklch(), and color(srgb ...)/color(display-p3 ...). Named colors,
 * calc(), missing components, and CSS relative colors are not supported.
 * Invalid inputs throw TypeError; finite but out-of-range inputs throw
 * RangeError. Commas and modern space/slash syntax cannot be mixed.
 */
export type RgbSpace = 'srgb' | 'display-p3';
export interface Rgba { type: 'rgba'; r: number; g: number; b: number; a: number; space: RgbSpace }
export interface Rgb { type: 'rgb'; r: number; g: number; b: number; a?: number; space?: RgbSpace }
export interface Hsl { type: 'hsl'; h: number; s: number; l: number; a?: number; space?: RgbSpace }
export interface Hsv { type: 'hsv'; h: number; s: number; v: number; a?: number; space?: RgbSpace }
export interface Oklab { type: 'oklab'; l: number; a: number; b: number; alpha?: number }
export interface Oklch { type: 'oklch'; l: number; c: number; h: number; alpha?: number }
export type Color = Rgba | Rgb | Hsl | Hsv | Oklab | Oklch;
export type ParsedColor = Rgba | (Rgb & { a: number }) | (Hsl & { a: number }) | (Hsv & { a: number })
  | (Oklab & { alpha: number }) | (Oklch & { alpha: number });
export type ColorInput = Color | string;
export type ColorFormat = 'hex' | 'rgb' | 'hsl' | 'hsv' | 'oklab' | 'oklch' | 'p3';

const clamp = (x: number): number => Math.min(1, Math.max(0, x));
const hue = (x: number): number => ((x % 360) + 360) % 360;
function number(value: unknown, name: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError(`${name} must be a finite number`);
  return value;
}
function range(value: unknown, min: number, max: number, name: string): number {
  const n = number(value, name);
  if (n < min || n > max) throw new RangeError(`${name} must be between ${min} and ${max}`);
  return n;
}
function alpha(value: unknown): number { return value === undefined ? 1 : range(value, 0, 1, 'alpha'); }
function space(value: unknown): RgbSpace {
  if (value !== 'srgb' && value !== 'display-p3') throw new TypeError('Invalid RGB space');
  return value;
}
const linear = (x: number): number => Math.abs(x) <= 0.04045 ? x / 12.92 : Math.sign(x) * ((Math.abs(x) + 0.055) / 1.055) ** 2.4;
const encoded = (x: number): number => Math.abs(x) <= 0.0031308 ? 12.92 * x : Math.sign(x) * (1.055 * Math.abs(x) ** (1 / 2.4) - 0.055);
type Vec = [number, number, number];
type Matrix = [Vec, Vec, Vec];
const mul = (m: Matrix, v: Vec): Vec => [
  m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
  m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
  m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
];
// D65 matrices: linear RGB <-> XYZ and XYZ <-> OKLab LMS.
const SRGB_XYZ: Matrix = [[0.4123907993, 0.3575843394, 0.1804807884], [0.2126390059, 0.7151686788, 0.0721923154], [0.0193308187, 0.1191947798, 0.9505321522]];
const P3_XYZ: Matrix = [[0.4865709486, 0.2656676932, 0.1982172852], [0.2289745641, 0.6917385218, 0.0792869141], [0, 0.0451133819, 1.0439443689]];
const XYZ_SRGB: Matrix = [[3.2409699419, -1.5373831776, -0.4986107603], [-0.9692436363, 1.8759675015, 0.0415550574], [0.0556300797, -0.2039769589, 1.0569715142]];
const XYZ_P3: Matrix = [[2.4934969119, -0.9313836179, -0.4027107845], [-0.8294889696, 1.7626640603, 0.0236246858], [0.0358458302, -0.0761723893, 0.956884524]];
const XYZ_LMS: Matrix = [[0.8190224379, 0.3619062601, -0.1288737815], [0.0329836539, 0.9292868616, 0.0361446664], [0.0481771894, 0.2642395318, 0.6335478285]];
const LMS_XYZ: Matrix = [[1.2268798734, -0.5578149966, 0.2813910502], [-0.0405757626, 1.1122868294, -0.0717110667], [-0.0763729497, -0.4214933239, 1.5869240244]];
const LMS_LAB: Matrix = [[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099], [0.0259040371, 0.7827717662, -0.808675766]];
const LAB_LMS: Matrix = [[1, 0.3963377774, 0.2158037573], [1, -0.1055613458, -0.0638541728], [1, -0.0894841775, -1.291485548]];
function rgbToXyz(v: Vec, s: RgbSpace): Vec { return mul(s === 'srgb' ? SRGB_XYZ : P3_XYZ, [linear(v[0]), linear(v[1]), linear(v[2])]); }
function xyzToRgb(v: Vec, s: RgbSpace): Vec {
  const c = mul(s === 'srgb' ? XYZ_SRGB : XYZ_P3, v);
  return [encoded(c[0]), encoded(c[1]), encoded(c[2])];
}
function xyzToLab(v: Vec): Vec {
  const c = mul(XYZ_LMS, v);
  return mul(LMS_LAB, [Math.cbrt(c[0]), Math.cbrt(c[1]), Math.cbrt(c[2])]);
}
function labToXyz(v: Vec): Vec {
  const c = mul(LAB_LMS, v);
  return mul(LMS_XYZ, [c[0] ** 3, c[1] ** 3, c[2] ** 3]);
}
/** Parse a supported color string into its typed representation. */
export function parseColor(input: string): ParsedColor {
  if (typeof input !== 'string') throw new TypeError('Color must be a string');
  const text = input.trim().toLowerCase();
  const hex = parseHex(text);
  if (hex) {
    return { type: 'rgb', r: hex[0] * 255, g: hex[1] * 255, b: hex[2] * 255, a: hex[3] };
  }
  const fn = /^([a-z]+)\(([^()]*)\)$/.exec(text);
  if (!fn) throw new TypeError('Unsupported color string');
  let name = fn[1], body = fn[2].trim();
  let rgbSpace: RgbSpace = 'srgb';
  if (name === 'color') {
    const match = /^(srgb|display-p3)\s+(.+)$/.exec(body);
    if (!match) throw new TypeError('Unsupported color space');
    rgbSpace = space(match[1]); body = match[2]; name = 'color';
  }
  if (!['rgb', 'rgba', 'hsl', 'hsla', 'hsv', 'hsva', 'oklab', 'oklch', 'color'].includes(name)) throw new TypeError('Unsupported color function');
  const comma = body.includes(',');
  if (comma && (body.includes('/') || ['oklab', 'oklch', 'color'].includes(name))) throw new TypeError('Invalid color syntax');
  let parts: string[], opacity: string | undefined;
  if (comma) {
    parts = body.split(',').map(p => p.trim());
    if (parts.some(p => /\s/.test(p)) || (parts.length !== 3 && parts.length !== 4)) throw new TypeError('Invalid color syntax');
    opacity = parts[3]; parts = parts.slice(0, 3);
  } else {
    const sections = body.split('/');
    if (sections.length > 2 || (sections.length === 2 && !sections[1].trim())) throw new TypeError('Invalid color syntax');
    parts = sections[0].trim().split(/\s+/); opacity = sections[1]?.trim();
  }
  if (parts.length !== 3) throw new TypeError('Expected three color components');
  const token = (s: string, percentScale?: number, suffix = ''): number => {
    const m = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)(%|deg|rad|grad|turn)?$/.exec(s);
    if (!m) throw new TypeError('Invalid color component');
    const n = Number(m[1]); number(n, 'component');
    if (m[2] === '%') { if (percentScale === undefined) throw new TypeError('Unexpected percentage'); return n * percentScale / 100; }
    if (m[2]) {
      if (suffix !== 'angle') throw new TypeError('Unexpected unit');
      return n * (m[2] === 'turn' ? 360 : m[2] === 'rad' ? 180 / Math.PI : m[2] === 'grad' ? 0.9 : 1);
    }
    return n;
  };
  const a = opacity === undefined ? 1 : alpha(token(opacity, 1));
  let result: ParsedColor;
  if (name === 'rgb' || name === 'rgba' || name === 'color') {
    const max = name === 'color' ? 1 : 255;
    const channels = parts.map(p => range(token(p, max), 0, max, 'RGB channel'));
    result = name === 'color' ? { type: 'rgba', r: channels[0], g: channels[1], b: channels[2], a, space: rgbSpace } : { type: 'rgb', r: channels[0], g: channels[1], b: channels[2], a };
  } else if (name === 'hsl' || name === 'hsla' || name === 'hsv' || name === 'hsva') {
    if (!parts[1].endsWith('%') || !parts[2].endsWith('%')) throw new TypeError('Saturation and lightness/value require percentages');
    const h = token(parts[0], undefined, 'angle'), s = range(token(parts[1], 100), 0, 100, 'saturation'), v = range(token(parts[2], 100), 0, 100, 'lightness/value');
    result = name.startsWith('hsl') ? { type: 'hsl', h, s, l: v, a } : { type: 'hsv', h, s, v, a };
  } else {
    const l = number(token(parts[0], 1), 'lightness');
    if (name === 'oklab') result = { type: 'oklab', l, a: token(parts[1], 0.4), b: token(parts[2], 0.4), alpha: a };
    else result = { type: 'oklch', l, c: range(token(parts[1], 0.4), 0, Infinity, 'chroma'), h: token(parts[2], undefined, 'angle'), alpha: a };
  }
  return result;
}

/** Convert to gamma-encoded RGBA. Conversion may produce out-of-gamut channels. */
export function toRgba(input: ColorInput, target: RgbSpace = 'srgb'): Rgba {
  space(target);
  const c = typeof input === 'string' ? parseColor(input) : input;
  if (!c || typeof c !== 'object') throw new TypeError('Invalid color');
  let xyz: Vec, opacity: number;
  switch (c.type) {
    case 'rgba': {
      // Extended channels are accepted to allow lossless round trips through RGBA.
      const v: Vec = [number(c.r, 'red'), number(c.g, 'green'), number(c.b, 'blue')];
      opacity = alpha(c.a); const source = space(c.space);
      if (source === target) return { type: 'rgba', r: v[0], g: v[1], b: v[2], a: opacity, space: target };
      xyz = rgbToXyz(v, source); break;
    }
    case 'rgb': {
      const v: Vec = [range(c.r, 0, 255, 'red') / 255, range(c.g, 0, 255, 'green') / 255, range(c.b, 0, 255, 'blue') / 255];
      opacity = alpha(c.a); const source = space(c.space ?? 'srgb');
      if (source === target) return { type: 'rgba', r: v[0], g: v[1], b: v[2], a: opacity, space: target };
      xyz = rgbToXyz(v, source); break;
    }
    case 'hsl': case 'hsv': {
      const h = number(c.h, 'hue'), s = range(c.s, 0, 100, 'saturation') / 100;
      let v: number, sv: number;
      if (c.type === 'hsl') { const l = range(c.l, 0, 100, 'lightness') / 100; v = l + s * Math.min(l, 1 - l); sv = v === 0 ? 0 : 2 * (1 - l / v); }
      else { v = range(c.v, 0, 100, 'value') / 100; sv = s; }
      opacity = alpha(c.a); const rgb = hsvRgb(h, sv, v), source = space(c.space ?? 'srgb');
      if (target === source) return { type: 'rgba', r: rgb[0], g: rgb[1], b: rgb[2], a: opacity, space: target };
      xyz = rgbToXyz(rgb, source); break;
    }
    case 'oklab': case 'oklch': {
      const l = number(c.l, 'lightness'); let a: number, b: number;
      if (c.type === 'oklab') { a = number(c.a, 'a'); b = number(c.b, 'b'); }
      else { const chroma = range(c.c, 0, Infinity, 'chroma'), h = number(c.h, 'hue') * Math.PI / 180; a = chroma * Math.cos(h); b = chroma * Math.sin(h); }
      opacity = alpha(c.alpha); xyz = labToXyz([l, a, b]); break;
    }
    default: throw new TypeError('Unsupported color object');
  }
  const [r, g, b] = xyzToRgb(xyz, target);
  return { type: 'rgba', r, g, b, a: opacity, space: target };
}

export type ObjectColorFormat = 'rgb' | 'hsl' | 'hsv' | 'oklab' | 'oklch' | 'rgba';
/** Convert to a typed object. RGB/HSL/HSV clip to target (default sRGB); OK colors retain gamut. */
export function convertColor(input: ColorInput, format: 'rgb', target?: RgbSpace): Rgb & { a: number; space: RgbSpace };
export function convertColor(input: ColorInput, format: 'hsl', target?: RgbSpace): Hsl & { a: number; space: RgbSpace };
export function convertColor(input: ColorInput, format: 'hsv', target?: RgbSpace): Hsv & { a: number; space: RgbSpace };
export function convertColor(input: ColorInput, format: 'oklab', target?: RgbSpace): Oklab & { alpha: number };
export function convertColor(input: ColorInput, format: 'oklch', target?: RgbSpace): Oklch & { alpha: number };
export function convertColor(input: ColorInput, format: 'rgba', target?: RgbSpace): Rgba;
export function convertColor(input: ColorInput, format: ObjectColorFormat, target?: RgbSpace): Color;
export function convertColor(input: ColorInput, format: ObjectColorFormat, target: RgbSpace = 'srgb'): Color {
  const c = toRgba(input, target);
  if (format === 'rgba') return c;
  if (format === 'oklab' || format === 'oklch') {
    const [l, a, b] = xyzToLab(rgbToXyz([c.r, c.g, c.b], target));
    if (format === 'oklab') return { type: 'oklab', l, a, b, alpha: c.a };
    const chroma = Math.hypot(a, b);
    return { type: 'oklch', l, c: chroma, h: chroma < 1e-7 ? 0 : hue(Math.atan2(b, a) * 180 / Math.PI), alpha: c.a };
  }
  const rgb = [clamp(c.r), clamp(c.g), clamp(c.b)] as Vec;
  if (format === 'rgb') return { type: 'rgb', r: rgb[0] * 255, g: rgb[1] * 255, b: rgb[2] * 255, a: c.a, space: target };
  const [h, s, v] = rgbHsv(rgb);
  if (format === 'hsv') return { type: 'hsv', h, s: s * 100, v: v * 100, a: c.a, space: target };
  if (format === 'hsl') { const l = v * (1 - s / 2); return { type: 'hsl', h, s: (l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l)) * 100, l: l * 100, a: c.a, space: target }; }
  throw new TypeError('Unsupported output format');
}

/** Serialize a color. HEX is 6 digits when opaque, otherwise 8 digits. */
export function formatColor(input: ColorInput, format: ColorFormat): string {
  const fmt = (n: number): string => String(Number(n.toFixed(6)));
  const suffix = (a: number): string => a === 1 ? '' : ` / ${fmt(a)}`;
  if (format === 'hex' || format === 'rgb' || format === 'p3') {
    const c = toRgba(input, format === 'p3' ? 'display-p3' : 'srgb');
    const channels = [c.r, c.g, c.b].map(clamp);
    if (format === 'hex') return serializeHex(channels as Vec, c.a === 1 ? undefined : c.a);
    if (format === 'p3') return `color(display-p3 ${channels.map(fmt).join(' ')}${suffix(c.a)})`;
    return `rgb(${channels.map(x => fmt(x * 255)).join(' ')}${suffix(c.a)})`;
  }
  if (format === 'hsl') { const c = convertColor(input, 'hsl'); return `hsl(${fmt(c.h)} ${fmt(c.s)}% ${fmt(c.l)}%${suffix(c.a)})`; }
  if (format === 'hsv') { const c = convertColor(input, 'hsv'); return `hsv(${fmt(c.h)} ${fmt(c.s)}% ${fmt(c.v)}%${suffix(c.a)})`; }
  if (format === 'oklab') { const c = convertColor(input, 'oklab'); return `oklab(${fmt(c.l)} ${fmt(c.a)} ${fmt(c.b)}${suffix(c.alpha)})`; }
  if (format === 'oklch') { const c = convertColor(input, 'oklch'); return `oklch(${fmt(c.l)} ${fmt(c.c)} ${fmt(c.h)}${suffix(c.alpha)})`; }
  throw new TypeError('Unsupported output format');
}
