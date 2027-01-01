<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Component } from 'vue'
import * as colorful from '../../src/index'
import { version } from '../../package.json'
import type {
  ColorFormat, ColorInput, RgbColor, RgbaColor, HslColor, HslaColor,
  HsvColor, HsvaColor, OklchColor, OklchaColor, OklabColor, OklabaColor
} from '../../src/index'
import { formatConversion } from './formatConversion'
import CopyButton from './CopyButton.vue'

const { ColorPickerDialog, convertColor, formatColor } = colorful

const formats = [
  { id: 'hex', label: 'HEX', space: 'hex' },
  { id: 'rgb', label: 'RGB object', space: 'rgb' },
  { id: 'rgbString', label: 'RGB string', space: 'rgb' },
  { id: 'hsl', label: 'HSL object', space: 'hsl' },
  { id: 'hslString', label: 'HSL string', space: 'hsl' },
  { id: 'hsv', label: 'HSV object', space: 'hsv' },
  { id: 'hsvString', label: 'HSV string', space: 'hsv' },
  { id: 'oklch', label: 'OKLCH object', space: 'oklch' },
  { id: 'oklchString', label: 'OKLCH string', space: 'oklch' },
  { id: 'oklab', label: 'OKLab object', space: 'oklab' },
  { id: 'oklabString', label: 'OKLab string', space: 'oklab' }
] as const
type Format = typeof formats[number]
type FormatId = Format['id']
type ModelValue = string | RgbColor | RgbaColor | HslColor | HslaColor | HsvColor | HsvaColor
  | OklchColor | OklchaColor | OklabColor | OklabaColor

const pickerNames = {
  hex: ['HexColorPicker', 'HexAlphaColorPicker'],
  rgb: ['RgbColorPicker', 'RgbaColorPicker'],
  rgbString: ['RgbStringColorPicker', 'RgbaStringColorPicker'],
  hsl: ['HslColorPicker', 'HslaColorPicker'],
  hslString: ['HslStringColorPicker', 'HslaStringColorPicker'],
  hsv: ['HsvColorPicker', 'HsvaColorPicker'],
  hsvString: ['HsvStringColorPicker', 'HsvaStringColorPicker'],
  oklch: ['OklchColorPicker', 'OklchaColorPicker'],
  oklchString: ['OklchStringColorPicker', 'OklchaStringColorPicker'],
  oklab: ['OklabColorPicker', 'OklabaColorPicker'],
  oklabString: ['OklabStringColorPicker', 'OklabaStringColorPicker']
} as const satisfies Record<FormatId, readonly [keyof typeof colorful, keyof typeof colorful]>

function findFormat(id: string): Format {
  const found = formats.find(item => item.id === id)
  if (!found) throw new Error(`Unknown picker format: ${id}`)
  return found
}

const formatId = ref<FormatId>('hex')
const alpha = ref(false)
const modal = ref(false)
const showSaturationBrightness = ref(false)
const showLabels = ref(false)
const showInput = ref(false)
const p3 = ref(false)
const model = ref<ModelValue>('#227819')
const finished = ref<ModelValue>()
const codeLanguage = ref<'javascript' | 'typescript'>('typescript')
const codeApi = ref<'composition' | 'options'>('composition')

const format = computed(() => findFormat(formatId.value))
const wideGamut = computed(() => ['oklch', 'oklab'].includes(format.value.space))
const pickerName = computed(() => {
  const id: FormatId = formatId.value
  return pickerNames[id][alpha.value ? 1 : 0]
})
const picker = computed<Component>(() => colorful[pickerName.value])
const pickerProps = computed<{ showSaturationBrightness: boolean; showLabels: boolean; showInput: boolean; gamut: 'p3' | 'srgb' }>(() => ({
  showSaturationBrightness: showSaturationBrightness.value,
  showLabels: showLabels.value,
  showInput: showInput.value,
  gamut: wideGamut.value && p3.value ? 'p3' : 'srgb'
}))

// Turns any picker value into input accepted by the conversion utilities.
function toColor(value: ModelValue): ColorInput {
  if (typeof value === 'string') return value
  if ('r' in value) return { type: 'rgb', ...value }
  if ('v' in value) return { type: 'hsv', ...value }
  if ('s' in value) return { type: 'hsl', ...value }
  if ('c' in value) return { type: 'oklch', ...value, alpha: 'a' in value ? value.a : undefined }
  return { type: 'oklab', ...value }
}

const round = (value: number, digits = 3) => Number(value.toFixed(digits))

function toModel(color: ColorInput, { id, space }: Format, withAlpha: boolean): ModelValue {
  if (space === 'hex') {
    const hex = formatColor(color, 'hex')
    if (!withAlpha) return hex.slice(0, 7)
    return hex.length === 7 ? `${hex}ff` : hex
  }

  const result = convertColor(color, space)
  const opacity = withAlpha ? round(result.type === 'oklch' || result.type === 'oklab' ? result.alpha ?? 1 : result.a ?? 1) : 1
  const digits = space === 'rgb' ? 0 : space.startsWith('ok') ? 5 : 3
  let values: [number, number, number]
  let object: Exclude<ModelValue, string>
  switch (result.type) {
    case 'rgb':
      values = [round(result.r, digits), round(result.g, digits), round(result.b, digits)]
      object = { r: values[0], g: values[1], b: values[2], ...(withAlpha ? { a: opacity } : {}) }
      break
    case 'hsl':
      values = [round(result.h, digits), round(result.s, digits), round(result.l, digits)]
      object = { h: values[0], s: values[1], l: values[2], ...(withAlpha ? { a: opacity } : {}) }
      break
    case 'hsv':
      values = [round(result.h, digits), round(result.s, digits), round(result.v, digits)]
      object = { h: values[0], s: values[1], v: values[2], ...(withAlpha ? { a: opacity } : {}) }
      break
    case 'oklch':
      values = [round(result.l, digits), round(result.c, digits), round(result.h, digits)]
      object = { l: values[0], c: values[1], h: values[2], ...(withAlpha ? { a: opacity } : {}) }
      break
    case 'oklab':
      values = [round(result.l, digits), round(result.a, digits), round(result.b, digits)]
      object = { l: values[0], a: values[1], b: values[2], ...(withAlpha ? { alpha: opacity } : {}) }
      break
    default:
      throw new Error(`Unexpected color format: ${result.type}`)
  }

  if (id.endsWith('String')) {
    if (space === 'oklch' || space === 'oklab') {
      return `${space}(${values.join(' ')}${withAlpha ? ` / ${opacity}` : ''})`
    }
    const unit = space === 'rgb' ? '' : '%'
    const channels: (number | string)[] = [values[0], `${values[1]}${unit}`, `${values[2]}${unit}`]
    if (withAlpha) channels.push(opacity)
    return `${space}${withAlpha ? 'a' : ''}(${channels.join(', ')})`
  }

  return object
}

// The value and picker change together so a picker never receives another format.
function select(nextId: string, nextAlpha: boolean) {
  const nextFormat = findFormat(nextId)
  model.value = toModel(toColor(model.value), nextFormat, nextAlpha)
  finished.value = undefined
  formatId.value = nextFormat.id
  alpha.value = nextAlpha
}

function selectFormat(event: Event) {
  if (!(event.target instanceof HTMLSelectElement)) throw new TypeError('Expected a format select')
  select(event.target.value, alpha.value)
}

function selectAlpha(event: Event) {
  if (!(event.target instanceof HTMLInputElement)) throw new TypeError('Expected an alpha checkbox')
  select(formatId.value, event.target.checked)
}

function changeEnd(value: ModelValue) {
  finished.value = value
}

const display = (value: ModelValue) => typeof value === 'string' ? value : JSON.stringify(value)
const swatch = computed(() => formatColor(toColor(model.value), 'p3'))
const selectedColorIsBright = computed(() => {
  const hex = formatColor(toColor(model.value), 'hex')
  const red = Number.parseInt(hex.slice(1, 3), 16)
  const green = Number.parseInt(hex.slice(3, 5), 16)
  const blue = Number.parseInt(hex.slice(5, 7), 16)
  const alpha = hex.length > 7 ? Number.parseInt(hex.slice(7, 9), 16) : 255
  return alpha < 128 || red * 299 + green * 587 + blue * 114 > 128000
})
const conversionFormats: ColorFormat[] = ['hex', 'rgb', 'hsl', 'hsv', 'oklch', 'oklab', 'p3']
const conversions = computed(() => conversionFormats
  .map(name => ({ name, value: formatConversion(toColor(model.value), name) })))

const code = computed(() => {
  const attributes = ['v-model="color"']
  if (showSaturationBrightness.value) attributes.push('show-saturation-brightness')
  if (showLabels.value) attributes.push('show-labels')
  if (showInput.value) attributes.push('show-input')
  if (pickerProps.value.gamut === 'p3') attributes.push('gamut="p3"')
  const tag = `<${pickerName.value} ${attributes.join(' ')} />`
  const imports: string[] = [pickerName.value]
  let template = tag

  if (modal.value) {
    imports.unshift('ColorPickerDialog')
    template = `<ColorPickerDialog label="Choose a color">\n    ${tag}\n  </ColorPickerDialog>`
  }

  const initial = typeof model.value === 'string' ? `'${model.value}'` : JSON.stringify(model.value)
  const lang = codeLanguage.value === 'typescript' ? ' lang="ts"' : ''
  let script: string

  if (codeApi.value === 'composition') {
    script = `<script setup${lang}>
import { ref } from 'vue'
import { ${imports.join(', ')} } from '@teckel/vue-colorful'

const color = ref(${initial})
<\/script>`
  } else {
    const component = codeLanguage.value === 'typescript'
      ? `import { defineComponent } from 'vue'

export default defineComponent({
  data() {
    return {
      color: ${initial}
    }
  }
})`
      : `export default {
  data() {
    return {
      color: ${initial}
    }
  }
}`
    script = `<script${lang}>
import { ${imports.join(', ')} } from '@teckel/vue-colorful'
${component}
<\/script>`
  }

  return `${script}

<template>
  ${template}
</template>`
})
</script>

<template>
  <main>
    <header>
      <h1>vue-colorful v{{ version }}</h1>
      <p>A compact color picker component for Vue. Try its options below.</p>
      <a href="https://github.com/teckel12/vue-colorful" target="_blank" rel="noopener">Documentation on GitHub</a>
    </header>

    <div class="layout">
      <section class="panel options">
        <h2>Options</h2>
        <label class="field">
          Color Format
          <select :value="formatId" @change="selectFormat">
            <option v-for="item in formats" :key="item.id" :value="item.id">{{ item.label }}</option>
          </select>
        </label>
        <label class="switch">
          <input type="checkbox" role="switch" :checked="alpha" @change="selectAlpha">
          Alpha channel
        </label>
        <label class="switch">
          <input v-model="modal" type="checkbox" role="switch">
          Modal dialog
        </label>
        <br>
        <h2>Switches</h2>
        <label class="switch">
          <input v-model="showSaturationBrightness" type="checkbox" role="switch">
          Show saturation & brightness
        </label>
        <label class="switch">
          <input v-model="showLabels" type="checkbox" role="switch">
          Show labels
        </label>
        <label class="switch">
          <input v-model="showInput" type="checkbox" role="switch">
          Show input
        </label>
        <label v-if="wideGamut" class="switch">
          <input v-model="p3" type="checkbox" role="switch">
          Use Display P3 gamut
        </label>
        <br>
        <h2>Code Options</h2>
        <label class="field">
          Language
          <select v-model="codeLanguage">
            <option value="javascript">JavaScript</option>
            <option value="typescript">TypeScript</option>
          </select>
        </label>
        <label class="field">
          Vue Component API
          <select v-model="codeApi">
            <option value="composition">Composition API</option>
            <option value="options">Options API</option>
          </select>
        </label>
      </section>

      <section class="panel stage">
        <h2>{{ pickerName }}</h2>
        <ColorPickerDialog v-if="modal" :key="`dialog-${pickerName}`" label="Choose a color">
          <template #trigger>
            <span class="swatch" :style="{ background: swatch }"></span>
            Choose a color
          </template>
          <component :is="picker" v-model="model" v-bind="pickerProps" @change-end="changeEnd" />
        </ColorPickerDialog>
        <component :is="picker" v-else :key="pickerName" v-model="model" v-bind="pickerProps" @change-end="changeEnd" />
      </section>

      <section class="panel values">
        <h2>Values</h2>
        <div class="preview" :class="{ 'preview--bright': selectedColorIsBright }" :style="{ '--color': swatch }">
          <CopyButton :text="display(model)" subject="Color" />
        </div>
        <dl>
          <dt>v-model</dt>
          <dd>{{ display(model) }}</dd>
          <dt>Last changeEnd</dt>
          <dd>{{ finished === undefined ? 'Not yet emitted' : display(finished) }}</dd>
        </dl>
        <h2>Conversions</h2>
        <dl>
          <template v-for="item in conversions" :key="item.name">
            <dt>{{ item.name }}</dt>
            <dd>{{ item.value }}</dd>
          </template>
        </dl>
      </section>
    </div>

    <section class="panel code">
      <div class="code-header">
        <h2>Code</h2>
        <CopyButton :text="code" subject="Code" />
      </div>
      <pre><code>{{ code }}</code></pre>
    </section>
  </main>
</template>

<style>
body {
  margin: 0;
  background: #252829;
  color: #f5f5f5;
  color-scheme: dark;
  font-family: Arial, sans-serif;
}
main {
  max-width: 960px;
  margin: 0 auto;
  padding: 1.5rem;
}
header {
  margin-bottom: 1.5rem;
  text-align: center;
}
a {
  color: #70ceff;
}
h1 {
  margin: 0;
}
h2 {
  margin: 0 0 1rem;
  font-size: 1rem;
}
.layout {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 298px), 1fr));
  gap: 1rem;
  margin-bottom: 1rem;
}
.panel {
  min-width: 0;
  padding: 1.25rem;
  border: 1px solid #494d4e;
  border-radius: 12px;
  background: #1f2223;
}
.stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: .75rem;
}
.field {
  display: grid;
  gap: .25rem;
  margin: .65rem 0;
}
.field select,
.stage input.vue-colorful__value[type=text] {
  min-height: 38px;
  height: 38px;
  border-radius: 8px;
  padding: .4rem;
  border: 1px solid #666;
  background: #363636;
  color: inherit;
  font: inherit;
}
.switch {
  display: flex;
  align-items: center;
  gap: .6rem;
  padding: .35rem 0;
  cursor: pointer;
}
.switch input {
  appearance: none;
  flex: none;
  width: 36px;
  height: 20px;
  margin: 0;
  border-radius: 10px;
  background: #757a7c;
  cursor: inherit;
}
.switch input::before {
  content: '';
  display: block;
  width: 16px;
  height: 16px;
  margin: 2px;
  border-radius: 50%;
  background: #202324;
  transition: transform .15s;
}
.switch input:checked {
  background: #2563eb;
}
.switch input:checked::before {
  transform: translateX(16px);
}
.stage>button {
  display: flex;
  align-items: center;
  gap: .5rem;
  padding: .5rem .75rem;
  border: 1px solid #666;
  border-radius: 8px;
  background: #363636;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.swatch {
  width: 20px;
  height: 20px;
  border-radius: 4px;
}
.preview {
  position: relative;
  height: 64px;
  margin-bottom: 1rem;
  border-radius: 8px;
  background: linear-gradient(var(--color), var(--color)), conic-gradient(#bbb 25%, #eee 0 50%, #bbb 0 75%, #eee 0) 0 0 / 12px 12px;
}
.code-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.copy-button {
  display: grid;
  width: 36px;
  height: 36px;
  margin: -8px -8px 0 0;
  padding: 8px;
  place-items: center;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: #c4c7c7;
  cursor: pointer;
  transition: all .15s ease-in-out;
}
.preview--bright .copy-button {
  color: #575757;
}
.copy-button:hover {
  color: #c4c7c7;
  border-color: #666;
  background-color: #444;
}
.copy-button:focus-visible {
  outline: 2px solid #70ceff;
  outline-offset: 2px;
}
.copy-button svg {
  width: 20px;
  height: 20px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.preview .copy-button {
  position: absolute;
  top: 6px;
  right: 6px;
  margin: 0;
}
.code code {
  font-size: 1rem;
}
dl {
  margin: 0 0 1.25rem;
}
dt {
  color: #c4c7c7;
  font-size: .75rem;
}
dd {
  margin: 0 0 .5rem;
  font-family: monospace;
  overflow-wrap: anywhere;
}
pre {
  margin: 0;
  overflow-x: auto;
}
</style>
