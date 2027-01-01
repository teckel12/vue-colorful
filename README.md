# vue-colorful

vue-colorful: A compact color picker component for Vue with no runtime dependencies

[![Color picker](https://github.com/teckel12/vue-colorful/raw/master/images/color-picker-compact.png)](https://vue-colorful.leethost.com/)

## Live demo

- [Demo playground](https://vue-colorful.leethost.com/)

## Features

- **Tree-shakeable**: Imports only the pickers and utilities you need
- **Small**: Tree-shaken `HexColorPicker` only 2.8 KiB minified and gzipped
- **No runtime dependencies**: The package does not rely on any external libraries at runtime
- **Inline or modal**: Use a picker [directly](#inline-picker) in your page, or wrap it in an optional [native modal dialog](#modal-dialog)
- **Flexible controls**: Use the color area with a mouse, pen or touch, or adjust [labeled range controls](#inline-picker) with a keyboard
- **Multiple color formats**: [Pick and convert](#picker-formats) HEX, RGB, HSL, HSV, OKLCH and OKLab colors, with alpha variants, see the [conversion utilities](#color-conversion-utilities)
- **TypeScript support**: Written in strict TypeScript and ships with [type declarations](#color-object-types)
- **Vue integration**: Bind [pickers](#inline-picker) with `v-model` and listen for changes during and after editing
- **Wide-gamut editing**: Edit OKLCH and OKLab colors in [Display P3](#display-p3) on supported displays and browsers

## Installation

```sh
npm i @teckel/vue-colorful
```

Or

```sh
yarn add @teckel/vue-colorful
```

The package imports its stylesheet automatically. Your application bundler must support CSS imports from dependencies. A Vite application without server-side rendering (SSR) needs no additional configuration.

If your application uses SSR, configure the bundler to process this package rather than externalizing it. Add the following to your Vite configuration:

```js
import { defineConfig } from 'vite'

export default defineConfig({
  ssr: {
    noExternal: ['@teckel/vue-colorful']
  }
})
```

## Inline picker

Pickers work on their own and do not require a dialog. Bind a picker directly to your color value:

```vue
<script setup>
import { ref } from 'vue'
import { HexColorPicker } from '@teckel/vue-colorful'

const color = ref('#aabbcc')
</script>

<template>
  <HexColorPicker v-model="color" />
</template>
```

Set `show-input` to add an editable color value below the controls. It works with every picker, uses that picker's format and updates the same `v-model`. Incomplete or invalid input remains visible without changing the color.

```vue
<HexColorPicker v-model="color" show-input />
```

## Modal dialog

To show a picker in a modal instead, wrap it in `ColorPickerDialog`. The wrapper supplies a trigger and an accessible native modal dialog. The dialog manages its own open state, or use `v-model:open` when the parent needs to control the dialog.

Set `show-input` on the picker to display an editable color value next to the dialog's Close button. It is hidden by default. The dialog uses the first picker in its default slot, so set `show-input` on that picker.

```vue
<ColorPickerDialog>
  <HexColorPicker v-model="color" show-input />
</ColorPickerDialog>
```

```vue
<script setup>
import { ref } from 'vue'
import { ColorPickerDialog, HexColorPicker } from '@teckel/vue-colorful'

const color = ref('#aabbcc')
</script>

<template>
  <ColorPickerDialog label="Choose a color">
    <HexColorPicker v-model="color" />
  </ColorPickerDialog>
</template>
```

To customize the trigger button's contents, use the `trigger` slot. The slot supplies the contents of the button created by the dialog, do not put another button inside it.

```vue
<ColorPickerDialog>
  <template #trigger>Color Picker</template>
  <HexColorPicker v-model="color" />
</ColorPickerDialog>
```

The picker has a hue slider and a color area for adjusting saturation and brightness with a mouse, pen or touch. Saturation and brightness sliders are visually hidden by default, but remain available to screen readers and appear when focused for keyboard use. Set `show-saturation-brightness` to keep them visible:

```vue
<HexColorPicker v-model="color" show-saturation-brightness />
```

The color area is 256 × 228 CSS pixels by default, shrinking to fit its container. Slider thumbs extend beyond the track ends, providing 256 CSS pixels of travel at the default width. Existing sliders use hue, saturation, brightness and opacity ranges, not RGB channel values.

Slider labels are hidden by default. Set `show-labels` to display them. When labels are hidden, the focused slider's label appears during keyboard navigation, and sliders retain accessible names for screen readers.

```vue
<HexColorPicker v-model="color" show-labels />
```

Set `close-label` to change the button text (default: `Close`):

```vue
<ColorPickerDialog close-label="Done">
  <HexColorPicker v-model="color" />
</ColorPickerDialog>
```

`HexColorInput` is an optional text input for entering HEX values. Import it from the package and bind it to the same `v-model` as a HEX picker. It keeps incomplete text visible and only emits valid colors, `prefixed` displays `#`, and `alpha` allows four-digit and eight-digit colors.

```vue
<HexColorInput v-model="color" prefixed />
```

## Picker formats

Each picker accepts `v-model` and emits `change` while editing and `changeEnd` when a pointer or keyboard interaction finishes. The alpha variants add an opacity control and always emit an alpha value.

| Picker | Example model value |
| --- | --- |
| `HexColorPicker` | `'#ff0088'` |
| `HexAlphaColorPicker` | `'#ff008880'` |
| `RgbColorPicker` / `RgbaColorPicker` | `{ r: 255, g: 0, b: 136 }` / `{ r: 255, g: 0, b: 136, a: 0.5 }` |
| `RgbStringColorPicker` / `RgbaStringColorPicker` | `'rgb(255, 0, 136)'` / `'rgba(255, 0, 136, 0.5)'` |
| `HslColorPicker` / `HslaColorPicker` | `{ h: 0, s: 100, l: 50 }` / `{ h: 0, s: 100, l: 50, a: 0.5 }` |
| `HslStringColorPicker` / `HslaStringColorPicker` | `'hsl(0, 100%, 50%)'` / `'hsla(0, 100%, 50%, 0.5)'` |
| `HsvColorPicker` / `HsvaColorPicker` | `{ h: 0, s: 100, v: 100 }` / `{ h: 0, s: 100, v: 100, a: 0.5 }` |
| `HsvStringColorPicker` / `HsvaStringColorPicker` | `'hsv(0, 100%, 100%)'` / `'hsva(0, 100%, 100%, 0.5)'` |
| `OklchColorPicker` / `OklchaColorPicker` | `{ l: 0.5, c: 0.1, h: 180 }` / `{ l: 0.5, c: 0.1, h: 180, a: 0.5 }` |
| `OklchStringColorPicker` / `OklchaStringColorPicker` | `'oklch(0.5 0.1 180)'` / `'oklch(0.5 0.1 180 / 0.5)'` |
| `OklabColorPicker` / `OklabaColorPicker` | `{ l: 0.5, a: 0.1, b: 0.1 }` / `{ l: 0.5, a: 0.1, b: 0.1, alpha: 0.5 }` |
| `OklabStringColorPicker` / `OklabaStringColorPicker` | `'oklab(0.5 0.1 0.1)'` / `'oklab(0.5 0.1 0.1 / 0.5)'` |

## Color models and ranges

RGB channels use 0–255, HSL/HSV saturation and lightness/value use 0–100, hue uses degrees, and opacity uses 0–1. OKLab lightness is nominally 0–1, OKLab `a` and `b` use CSS units, and OKLCH chroma is a CSS unit with lightness nominally 0–1. HSV strings are library syntax, not CSS colors. Invalid model values throw instead of silently changing the color.

Color conversions wrap hue to 0–360 degrees and accept extended OKLab/OKLCH lightness values. Conversion `Rgba` channels are gamma-encoded in their indicated RGB space and may fall outside 0–1 to preserve out-of-gamut colors.

## Color object types

Import the object types with `import type` and use them to type `v-model` values. For a reactive Vue `v-model`, wrap the selected value in `ref`:

```vue
<script setup>
import { ref } from 'vue'
import { HslColorPicker } from '@teckel/vue-colorful'
import type { HslColor } from '@teckel/vue-colorful'

const myHslValue = ref<HslColor>({ h: 328, s: 100, l: 50 })
</script>

<template>
  <HslColorPicker v-model="myHslValue" />
</template>
```

The same pattern applies to `RgbaColor`, `HslColor`, `HslaColor`, `HsvColor`, `HsvaColor`, `OklchColor`, `OklchaColor`, `OklabColor`, and `OklabaColor`, along with their corresponding picker components.

## Color conversions

The conversion utilities also export types for their discriminated color objects. Use the overload return types and conversion types directly:

```ts
import { convertColor, toRgba } from '@teckel/vue-colorful'
import type { Hsv, Rgba } from '@teckel/vue-colorful'

const hsv: Hsv = convertColor('#ff0088', 'hsv')
const rgba: Rgba = toRgba(hsv)

// The returned objects are ready to pass to conversion helpers:
convertColor(rgba, 'oklch')
convertColor(hsv, 'hsl', 'display-p3')
```

## Color conversion utilities

For applications needing several representations at once, use the independent conversion functions:

```ts
import { convertColor, formatColor } from '@teckel/vue-colorful'

const hex = '#aabbcc80'
const rgb = convertColor(hex, 'rgb')       // typed object, includes type and alpha
const oklch = convertColor(hex, 'oklch')   // typed object, includes type and alpha
const hsl = formatColor(hex, 'hsl')        // string
const p3 = formatColor(hex, 'p3')          // color(display-p3 ...)
```

`convertColor` accepts `rgb`, `hsl`, `hsv`, `oklab`, `oklch`, or `rgba` as the output format. `formatColor` accepts `hex`, `rgb`, `hsl`, `hsv`, `oklab`, `oklch`, or `p3`. These helpers accept supported color strings or discriminated objects such as `{ type: 'hsv', h: 180, s: 50, v: 100 }`. Hex output includes an alpha channel only when it is not opaque. Named colors and arbitrary CSS expressions are not supported.

Supported strings include `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `rgb()`/`rgba()`, `hsl()`/`hsla()`, `hsv()`/`hsva()`, `oklab()`, `oklch()`, and `color(srgb ...)`/`color(display-p3 ...)`. Missing components and relative colors are not supported, and comma syntax cannot be mixed with space/slash syntax. Invalid inputs throw `TypeError`; finite values outside their allowed range throw `RangeError`.

RGB, HEX, HSL, HSV, and P3 output clips channels to the destination gamut; OKLab and OKLCH output does not. Alpha is not gamut mapped.

## Display P3

The OKLCH and OKLab pickers accept `gamut="p3"` to edit in Display P3 instead of the default sRGB gamut. Out-of-gamut inputs are clipped to the selected editing gamut. Output as OKLCH/OKLab preserves selected P3 colors, conversion to HEX, RGB, HSL or HSV clips to sRGB. On a browser or display without P3 support, the visual rendering cannot show the full P3 gamut.

When using the conversion utilities for P3 editing, keep the color as `Rgba` in `display-p3` and call `convertColor(value, 'rgb', 'display-p3')` (or use `hsl` or `hsv`) for editing coordinates. The returned object carries its space; after editing its channels, pass it to `toRgba(value, 'display-p3')`. HSL/HSV objects in Display P3 are editing coordinates, not CSS `hsl()`/`hsv()` colors. Converting to an sRGB RGB/HSL/HSV object or serializing as HEX/RGB/HSL/HSV clips P3-only colors. OKLab and OKLCH edits preserve P3 gamut without selecting an RGB space.

## Browser support

Wide-gamut color display requires CSS Display P3 support and a wide-gamut display.

## Accessibility status

The package has not been independently audited for accessibility or tested across a browser matrix. An automated axe check covers the open picker in jsdom, excluding color contrast, it does not replace testing with assistive technology.

## Local development

The recommended Node.js version for development is 24.17.0. If using nvm, run `nvm use` from the repository root. Otherwise, select the Node.js version with your preferred method.

To set up the development environment (or if dependencies change), run this command from the repository root:

```sh
nvm use && npm install && npm --prefix demo install
```

### Running the demo locally

```sh
cd demo
npm run dev
```

Open [http://localhost:5173/](http://localhost:5173/) in your browser.

### Building the demo

```sh
cd demo
npm run build
```
