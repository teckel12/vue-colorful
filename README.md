# vue-colorful

Tiny color picker component for Vue 3, written in TypeScript, with no runtime dependencies.

![Color picker with hidden labels](images/color-picker-compact.png) ![Color picker with labeled saturation and brightness sliders](images/color-picker-sliders.png)

## Features

- **Small**: A minified, tree-shaken JavaScript measures just 2.4 KB gzipped
- **Tree-shakeable**: Import only the pickers and utilities you need
- **No runtime dependencies**: The package does not rely on any external libraries at runtime
- **Multiple color formats**: Pick and convert HEX, RGB, HSL, HSV, OKLCH and OKLab colors, with alpha variants
- **Wide-gamut editing**: Edit OKLCH and OKLab colors in Display P3 on supported displays and browsers
- **TypeScript support**: Written in strict TypeScript and ships with type declarations
- **Vue integration**: Bind pickers with `v-model` and listen for changes during and after editing
- **Flexible controls**: Use the color area with a mouse, pen or touch, or adjust labeled range controls with a keyboard
- **Inline or modal**: Use a picker directly in your page, or wrap it in an optional native modal dialog

## Installation

```sh
npm install @teckel/vue-colorful
# or
yarn add @teckel/vue-colorful
```

The package imports its stylesheet automatically. Your application bundler must support CSS imports from dependencies. A Vite application without server-side rendering (SSR) needs no additional configuration.

If your application uses SSR, configure the bundler to process this package rather than externalizing it. Add the following to your Vite configuration:

```ts
import { defineConfig } from 'vite'

export default defineConfig({
  ssr: {
    noExternal: ['@teckel/vue-colorful']
  }
})
```

This setting only affects SSR, it does not enable SSR.

## Inline picker

Pickers work on their own and do not require a dialog. Bind a picker directly to your color value:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { HexColorPicker } from '@teckel/vue-colorful'

const color = ref('#aabbcc')
</script>

<template>
  <HexColorPicker v-model="color" />
</template>
```

## Modal

To show a picker in a modal instead, wrap it in `ColorPickerDialog`. The wrapper supplies a trigger and an accessible native modal dialog. Use `v-model:open` when the parent needs to control the dialog; otherwise the dialog manages its own open state.

The dialog automatically displays an editable color value next to its Close button for the first picker in its default slot. The field uses that picker's format and updates the same `v-model`; incomplete or invalid input remains visible without changing the color.

```vue
<script setup lang="ts">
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

To customize the trigger button's contents, use the `trigger` slot. The slot supplies the contents of the button created by the dialog; do not put another button inside it.

```vue
<ColorPickerDialog>
  <template #trigger>Color Picker</template>
  <HexColorPicker v-model="color" />
</ColorPickerDialog>
```

The picker has a hue slider and a color area for adjusting saturation and brightness with a mouse, pen or touch. Saturation and brightness sliders are visually hidden by default, but remain available to screen readers and appear when focused for keyboard use. Set `show-saturation-brightness` on any picker to keep them visible:

```vue
<HexColorPicker v-model="color" show-saturation-brightness />
```

Slider labels are shown by default. Set `hide-labels` on any picker to hide them. The focused slider's label appears during keyboard navigation, and sliders retain accessible names for screen readers.

```vue
<HexColorPicker v-model="color" hide-labels />
```

Set `close-label` to change the button text (default: `Close`):

```vue
<ColorPickerDialog close-label="Done">
  <HexColorPicker v-model="color" />
</ColorPickerDialog>
```

`HexColorInput` is an optional text input for entering HEX values. Import it from the package and bind it to the same `v-model` as a HEX picker. It keeps incomplete text visible and only emits valid colors; `prefixed` displays `#`, and `alpha` allows four- and eight-digit colors.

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

RGB channels use 0–255, HSL/HSV saturation and lightness/value use 0–100, hue uses degrees, and opacity uses 0–1. HSV strings are library syntax, not CSS colors. Invalid model values throw instead of silently changing the color. The package exports corresponding TypeScript interfaces, such as `RgbColor` and `OklabaColor`.

The OKLCH and OKLab pickers accept `gamut="p3"` to edit in Display P3 instead of the default sRGB gamut. Out-of-gamut inputs are clipped to the selected editing gamut. Output as OKLCH/OKLab preserves selected P3 colors; conversion to HEX, RGB, HSL or HSV clips to sRGB. On a browser or display without P3 support, the visual rendering cannot show the full P3 gamut.

For applications needing several representations at once, use the independent conversion functions:

```ts
import { convertColor, formatColor } from '@teckel/vue-colorful'

const hex = '#aabbcc80'
const rgb = convertColor(hex, 'rgb')       // typed object; includes type and alpha
const oklch = convertColor(hex, 'oklch')   // typed object; includes type and alpha
const hsl = formatColor(hex, 'hsl')        // string
const p3 = formatColor(hex, 'p3')          // color(display-p3 ...)
```

`convertColor` accepts `rgb`, `hsl`, `hsv`, `oklab`, `oklch`, or `rgba` as the output format; `formatColor` accepts `hex`, `rgb`, `hsl`, `hsv`, `oklab`, `oklch`, or `p3`. These helpers accept supported color strings or discriminated objects such as `{ type: 'hsv', h: 180, s: 50, v: 100 }`. Hex output includes 0alpha only when it is not opaque. Named colors and arbitrary CSS expressions are not supported.

## Browser support

Vue 3 does not support Internet Explorer. This package requires native Pointer Events and the HTML dialog `showModal()` API for its modal; no polyfills are included. Wide-gamut color display also requires CSS Display P3 support and a wide-gamut display. Check support in your target browsers and test with your application's assistive technologies.

## Current verification

The package has not been independently audited for accessibility or tested across a browser matrix. An automated axe check covers the open picker in jsdom, excluding color contrast; it does not replace testing with assistive technology.
