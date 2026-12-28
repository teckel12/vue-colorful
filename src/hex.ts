import type { RgbChannels } from "./rgb";

export function validHexDigits(value: string, alpha: boolean): boolean {
  return (alpha
    ? /^(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i
    : /^(?:[\da-f]{3}|[\da-f]{6})$/i).test(value);
}

export function parseHex(input: string): [number, number, number, number] | null {
  const match = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.exec(input.trim());
  if (!match) return null;
  let value = match[1];
  if (value.length <= 4) value = [...value].map(c => c + c).join("");
  return [
    parseInt(value.slice(0, 2), 16) / 255,
    parseInt(value.slice(2, 4), 16) / 255,
    parseInt(value.slice(4, 6), 16) / 255,
    value.length === 8 ? parseInt(value.slice(6, 8), 16) / 255 : 1,
  ];
}

export function serializeHex(rgb: RgbChannels, alpha?: number): string {
  return "#" + [...rgb, ...(alpha === undefined ? [] : [alpha])]
    .map(channel => Math.round(Math.min(1, Math.max(0, channel)) * 255).toString(16).padStart(2, "0"))
    .join("");
}
