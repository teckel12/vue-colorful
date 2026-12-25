# vue-colorful

Color pickers for Vue 3, written in TypeScript. Vue is a peer dependency; there
are no runtime color-library dependencies.

## Installation

```sh
npm install @teckel/vue-colorful
# or
yarn add @teckel/vue-colorful
```

Import the stylesheet once in your app:

```ts
import '@teckel/vue-colorful/style.css'
```

## Modal

`ColorPickerDialog` supplies a trigger and an accessible native modal dialog.
Its default slot contains the picker. Use `v-model:open` when the parent needs
to control the dialog; otherwise the dialog manages its own open state.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ColorPickerDialog, HexColorInput, HexColorPicker } from '@teckel/vue-colorful'

const color = ref('#aabbcc')
</script>

<template>
  <ColorPickerDialog label="Choose a color">
    <template #trigger>Choose color</template>
    <HexColorPicker v-model="color" />
  </ColorPickerDialog>
</template>
```

The picker has native range controls for hue, saturation and brightness, and
an additional opacity control for alpha-enabled formats. The color area also
supports mouse, pen and touch. The ranges can be operated with the keyboard.
The dialog's close button and Escape key dismiss it and focus returns to its
opener.

`HexColorInput` is an optional text input for entering HEX values. Bind it to
the same `v-model` as a HEX picker. It keeps incomplete text visible and only
emits valid colors; `prefixed` displays `#`, and `alpha` allows four- and
eight-digit colors.

```vue
<HexColorInput v-model="color" prefixed />
```

## Picker formats

Each picker accepts `v-model` and emits `change` while editing and `changeEnd`
when a pointer or keyboard interaction finishes. The alpha variants add an
opacity control and always emit an alpha value.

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

RGB channels use 0–255, HSL/HSV saturation and lightness/value use 0–100,
hue uses degrees, and opacity uses 0–1. HSV strings are library syntax, not
CSS colors. Invalid model values throw instead of silently changing the color.
The package exports corresponding TypeScript interfaces, such as `RgbColor`
and `OklabaColor`.

The OKLCH and OKLab pickers accept `gamut="p3"` to edit in Display P3 instead
of the default sRGB gamut. Out-of-gamut inputs are clipped to the selected
editing gamut. Output as OKLCH/OKLab preserves selected P3 colors; conversion to
HEX, RGB, HSL or HSV clips to sRGB. On a browser or display without P3 support,
the visual rendering cannot show the full P3 gamut.

For applications needing several representations at once, use the independent
conversion functions:

```ts
import { convertColor, formatColor } from '@teckel/vue-colorful'

const hex = '#aabbcc80'
const rgb = convertColor(hex, 'rgb')       // typed object; includes type and alpha
const oklch = convertColor(hex, 'oklch')   // typed object; includes type and alpha
const hsl = formatColor(hex, 'hsl')        // string
const p3 = formatColor(hex, 'p3')          // color(display-p3 ...)
```

`convertColor` accepts `rgb`, `hsl`, `hsv`, `oklab`, `oklch`, or `rgba` as
the output format; `formatColor` accepts `hex`, `rgb`, `hsl`, `hsv`, `oklab`,
`oklch`, or `p3`. These helpers accept supported color strings or discriminated
objects such as `{ type: 'hsv', h: 180, s: 50, v: 100 }`. Hex output includes
alpha only when it is not opaque. Named colors and arbitrary CSS expressions
are not supported.

## Browser support

Vue 3 does not support Internet Explorer. This package requires native Pointer
Events and the HTML dialog `showModal()` API for its modal; no polyfills are
included. Wide-gamut color display also requires CSS Display P3 support and a
wide-gamut display. Check support in your target browsers and test with your
application's assistive technologies.

## Current verification

The package has not been independently audited for accessibility or tested
across a browser matrix. An automated axe check covers the open picker in jsdom,
excluding color contrast; it does not replace testing with assistive technology.
A minified, tree-shaken `HexColorPicker` currently measures 1,660 bytes gzipped
with Vue excluded, plus 429 bytes of CSS. The test suite currently reports 100%
statement, branch, function and line coverage.
