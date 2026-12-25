import { createPicker } from "./createPicker";
import { parseHex, serializeHex } from "./hex";
import { hsvRgb, rgbHsv } from "./rgb";
import type { Hsva } from "./PickerControls";

function decode(value: string): Hsva {
  const color = parseHex(value);
  if (!color) throw new TypeError("Invalid HEX color");
  const [h, s, v] = rgbHsv([color[0], color[1], color[2]]);
  return { h, s: s * 100, v: v * 100, a: color[3] };
}

function encode(value: Hsva, alpha: boolean): string {
  return serializeHex(hsvRgb(value.h, value.s / 100, value.v / 100), alpha ? value.a : undefined);
}

export const HexColorPicker = /* @__PURE__ */ createPicker<string>(
  "HexColorPicker", false, false, decode, value => encode(value, false),
);
export const HexAlphaColorPicker = /* @__PURE__ */ createPicker<string>(
  "HexAlphaColorPicker", true, false, decode, value => encode(value, true),
);
