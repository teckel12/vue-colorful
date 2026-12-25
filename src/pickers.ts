import { convertColor, type Color, type ColorInput } from "./color";
import { createPicker } from "./createPicker";
export { HexColorPicker, HexAlphaColorPicker } from "./hexPickers";

export interface RgbColor { r: number; g: number; b: number }
export interface RgbaColor extends RgbColor { a: number }
export interface HslColor { h: number; s: number; l: number }
export interface HslaColor extends HslColor { a: number }
export interface HsvColor { h: number; s: number; v: number }
export interface HsvaColor extends HsvColor { a: number }
export interface OklchColor { l: number; c: number; h: number }
export interface OklchaColor extends OklchColor { a: number }
export interface OklabColor { l: number; a: number; b: number }
export interface OklabaColor extends OklabColor { alpha: number }

type Format = "rgb" | "hsl" | "hsv" | "oklch" | "oklab";
type Value = string | RgbColor | RgbaColor | HslColor | HslaColor | HsvColor | HsvaColor | OklchColor | OklchaColor | OklabColor | OklabaColor;
const round = (n: number, precision = 3) => Number(n.toFixed(precision));

function decode(value: Value, format: Format): ColorInput {
  if (typeof value === "string") return value;
  switch (format) {
    case "rgb": return { type: "rgb", ...(value as RgbaColor) };
    case "hsl": return { type: "hsl", ...(value as HslaColor) };
    case "hsv": return { type: "hsv", ...(value as HsvaColor) };
    case "oklch": {
      const c = value as OklchaColor;
      return { type: "oklch", l: c.l, c: c.c, h: c.h, alpha: c.a };
    }
    case "oklab": return { type: "oklab", ...(value as OklabaColor) };
  }
}

function encode(input: Color, format: Format, alpha: boolean, string: boolean): Value {
  if (format === "rgb") {
    const c = convertColor(input, "rgb");
    const rgb = { r: Math.round(c.r), g: Math.round(c.g), b: Math.round(c.b) };
    const a = round(c.a ?? 1);
    if (string) return `${alpha ? "rgba" : "rgb"}(${rgb.r}, ${rgb.g}, ${rgb.b}${alpha ? `, ${a}` : ""})`;
    return alpha ? { ...rgb, a } : rgb;
  }
  if (format === "hsl" || format === "hsv") {
    const c = format === "hsl" ? convertColor(input, "hsl") : convertColor(input, "hsv");
    const h = round(c.h), s = round(c.s), a = round(c.a ?? 1);
    const value = round(c.type === "hsl" ? c.l : c.v);
    if (string) return `${format}${alpha ? "a" : ""}(${h}, ${s}%, ${value}%${alpha ? `, ${a}` : ""})`;
    const result = format === "hsl" ? { h, s, l: value } : { h, s, v: value };
    return alpha ? { ...result, a } : result;
  }
  if (format === "oklch") {
    const c = convertColor(input, "oklch");
    const result = { l: round(c.l, 5), c: round(c.c, 5), h: round(c.h, 3) };
    const a = round(c.alpha ?? 1);
    if (string) return `oklch(${result.l} ${result.c} ${result.h}${alpha ? ` / ${a}` : ""})`;
    return alpha ? { ...result, a } : result;
  }
  const c = convertColor(input, "oklab");
  const result = { l: round(c.l, 5), a: round(c.a, 5), b: round(c.b, 5) };
  const opacity = round(c.alpha ?? 1);
  if (string) return `oklab(${result.l} ${result.a} ${result.b}${alpha ? ` / ${opacity}` : ""})`;
  return alpha ? { ...result, alpha: opacity } : result;
}

function makePicker<T extends Value>(name: string, format: Format, alpha = false, string = false) {
  return createPicker<T>(name, alpha, format === "oklab" || format === "oklch",
    (value, space) => {
      const color = convertColor(decode(value, format), "hsv", space);
      return { h: color.h, s: color.s, v: color.v, a: color.a ?? 1 };
    },
    (value, space) => encode({ type: "hsv", ...value, space }, format, alpha, string) as T,
  );
}

export const RgbColorPicker = /* @__PURE__ */ makePicker<RgbColor>("RgbColorPicker", "rgb");
export const RgbaColorPicker = /* @__PURE__ */ makePicker<RgbaColor>("RgbaColorPicker", "rgb", true);
export const RgbStringColorPicker = /* @__PURE__ */ makePicker<string>("RgbStringColorPicker", "rgb", false, true);
export const RgbaStringColorPicker = /* @__PURE__ */ makePicker<string>("RgbaStringColorPicker", "rgb", true, true);
export const HslColorPicker = /* @__PURE__ */ makePicker<HslColor>("HslColorPicker", "hsl");
export const HslaColorPicker = /* @__PURE__ */ makePicker<HslaColor>("HslaColorPicker", "hsl", true);
export const HslStringColorPicker = /* @__PURE__ */ makePicker<string>("HslStringColorPicker", "hsl", false, true);
export const HslaStringColorPicker = /* @__PURE__ */ makePicker<string>("HslaStringColorPicker", "hsl", true, true);
export const HsvColorPicker = /* @__PURE__ */ makePicker<HsvColor>("HsvColorPicker", "hsv");
export const HsvaColorPicker = /* @__PURE__ */ makePicker<HsvaColor>("HsvaColorPicker", "hsv", true);
export const HsvStringColorPicker = /* @__PURE__ */ makePicker<string>("HsvStringColorPicker", "hsv", false, true);
export const HsvaStringColorPicker = /* @__PURE__ */ makePicker<string>("HsvaStringColorPicker", "hsv", true, true);
export const OklchColorPicker = /* @__PURE__ */ makePicker<OklchColor>("OklchColorPicker", "oklch");
export const OklchaColorPicker = /* @__PURE__ */ makePicker<OklchaColor>("OklchaColorPicker", "oklch", true);
export const OklchStringColorPicker = /* @__PURE__ */ makePicker<string>("OklchStringColorPicker", "oklch", false, true);
export const OklchaStringColorPicker = /* @__PURE__ */ makePicker<string>("OklchaStringColorPicker", "oklch", true, true);
export const OklabColorPicker = /* @__PURE__ */ makePicker<OklabColor>("OklabColorPicker", "oklab");
export const OklabaColorPicker = /* @__PURE__ */ makePicker<OklabaColor>("OklabaColorPicker", "oklab", true);
export const OklabStringColorPicker = /* @__PURE__ */ makePicker<string>("OklabStringColorPicker", "oklab", false, true);
export const OklabaStringColorPicker = /* @__PURE__ */ makePicker<string>("OklabaStringColorPicker", "oklab", true, true);
