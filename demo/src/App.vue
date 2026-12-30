<script setup>
import { computed, ref } from 'vue'
import * as colorful from '@teckel/vue-colorful'

const { ColorPickerDialog, HexColorInput, convertColor, formatColor } = colorful

const formats = [
  { id: 'hex', label: 'HEX', name: 'Hex', space: 'hex' },
  { id: 'rgb', label: 'RGB object', name: 'Rgb', space: 'rgb' },
  { id: 'rgbString', label: 'RGB string', name: 'RgbString', space: 'rgb' },
  { id: 'hsl', label: 'HSL object', name: 'Hsl', space: 'hsl' },
  { id: 'hslString', label: 'HSL string', name: 'HslString', space: 'hsl' },
  { id: 'hsv', label: 'HSV object', name: 'Hsv', space: 'hsv' },
  { id: 'hsvString', label: 'HSV string', name: 'HsvString', space: 'hsv' },
  { id: 'oklch', label: 'OKLCH object', name: 'Oklch', space: 'oklch' },
  { id: 'oklchString', label: 'OKLCH string', name: 'OklchString', space: 'oklch' },
  { id: 'oklab', label: 'OKLab object', name: 'Oklab', space: 'oklab' },
  { id: 'oklabString', label: 'OKLab string', name: 'OklabString', space: 'oklab' }
]
const findFormat = id => formats.find(item => item.id === id)

const formatId = ref('hex')
const alpha = ref(false)
const modal = ref(false)
const showSaturationBrightness = ref(false)
const hideLabels = ref(false)
const p3 = ref(false)
const model = ref('#3b82f6')
const finished = ref()

const format = computed(() => findFormat(formatId.value))
const wideGamut = computed(() => ['oklch', 'oklab'].includes(format.value.space))
const pickerName = computed(() => {
  const { name } = format.value
  if (!alpha.value) return `${name}ColorPicker`
  if (name === 'Hex') return 'HexAlphaColorPicker'
  return `${name.replace(/^(Rgb|Hsl|Hsv|Oklch|Oklab)/, '$1a')}ColorPicker`
})
const picker = computed(() => colorful[pickerName.value])
const pickerProps = computed(() => ({
  showSaturationBrightness: showSaturationBrightness.value,
  hideLabels: hideLabels.value,
  gamut: wideGamut.value && p3.value ? 'p3' : 'srgb'
}))

// Turns any picker value into input accepted by the conversion utilities.
function toColor(value) {
  if (typeof value === 'string') return value
  const { space } = format.value
  if (space !== 'oklch') return { type: space, ...value }
  const { a, ...channels } = value
  return { type: space, ...channels, alpha: a }
}

const round = (value, digits = 3) => Number(value.toFixed(digits))

function toModel(color, { id, space }, withAlpha) {
  if (space === 'hex') {
    const hex = formatColor(color, 'hex')
    if (!withAlpha) return hex.slice(0, 7)
    return hex.length === 7 ? `${hex}ff` : hex
  }

  const result = convertColor(color, space)
  const opacity = withAlpha ? round(result.alpha ?? result.a) : 1
  const keys = { rgb: ['r', 'g', 'b'], hsl: ['h', 's', 'l'], hsv: ['h', 's', 'v'], oklch: ['l', 'c', 'h'], oklab: ['l', 'a', 'b'] }[space]
  const digits = space === 'rgb' ? 0 : space.startsWith('ok') ? 5 : 3
  const values = keys.map(key => round(result[key], digits))

  if (id.endsWith('String')) {
    if (space === 'oklch' || space === 'oklab') {
      return `${space}(${values.join(' ')}${withAlpha ? ` / ${opacity}` : ''})`
    }
    const unit = space === 'rgb' ? '' : '%'
    const channels = [values[0], `${values[1]}${unit}`, `${values[2]}${unit}`]
    if (withAlpha) channels.push(opacity)
    return `${space}${withAlpha ? 'a' : ''}(${channels.join(', ')})`
  }

  const object = Object.fromEntries(keys.map((key, index) => [key, values[index]]))
  if (withAlpha) object[space === 'oklab' ? 'alpha' : 'a'] = opacity
  return object
}

// The value and picker change together so a picker never receives another format.
function select(nextId, nextAlpha) {
  model.value = toModel(toColor(model.value), findFormat(nextId), nextAlpha)
  finished.value = undefined
  formatId.value = nextId
  alpha.value = nextAlpha
}

const display = value => typeof value === 'string' ? value : JSON.stringify(value)
const swatch = computed(() => formatColor(toColor(model.value), 'p3'))
const conversions = computed(() => ['hex', 'rgb', 'hsl', 'hsv', 'oklch', 'oklab', 'p3']
  .map(name => ({ name, value: formatColor(toColor(model.value), name) })))

const code = computed(() => {
  const attributes = ['v-model="color"']
  if (showSaturationBrightness.value) attributes.push('show-saturation-brightness')
  if (hideLabels.value) attributes.push('hide-labels')
  if (pickerProps.value.gamut === 'p3') attributes.push('gamut="p3"')
  const tag = `<${pickerName.value} ${attributes.join(' ')} />`
  const imports = [pickerName.value]
  let template = tag

  if (modal.value) {
    imports.unshift('ColorPickerDialog')
    template = `<ColorPickerDialog label="Choose a color">\n    ${tag}\n  </ColorPickerDialog>`
  } else if (formatId.value === 'hex') {
    imports.push('HexColorInput')
    template += `\n  <HexColorInput v-model="color"${alpha.value ? ' alpha' : ''} prefixed />`
  }

  const initial = typeof model.value === 'string' ? `'${model.value}'` : JSON.stringify(model.value)
  return `<script setup>
import { ref } from 'vue'
import { ${imports.join(', ')} } from '@teckel/vue-colorful'

const color = ref(${initial})
<\/script>

<template>
  ${template}
</template>`
})
</script>

<template>
  <main>
    <header>
      <h1>vue-colorful</h1>
      <p>A compact color picker component for Vue. Try its options below.</p>
      <a href="https://github.com/teckel12/vue-colorful" target="_blank" rel="noopener">Documentation on GitHub</a>
    </header>

    <div class="layout">
      <section class="panel">
        <h2>Options</h2>
        <label class="field">
          Picker format
          <select :value="formatId" @change="select($event.target.value, alpha)">
            <option v-for="item in formats" :key="item.id" :value="item.id">{{ item.label }}</option>
          </select>
        </label>
        <label class="switch">
          <input type="checkbox" role="switch" :checked="alpha" @change="select(formatId, $event.target.checked)">
          Alpha channel
        </label>
        <label class="switch">
          <input v-model="modal" type="checkbox" role="switch">
          Modal dialog
        </label>
        <label class="switch">
          <input v-model="showSaturationBrightness" type="checkbox" role="switch">
          <code>show-saturation-brightness</code>
        </label>
        <label class="switch">
          <input v-model="hideLabels" type="checkbox" role="switch">
          <code>hide-labels</code>
        </label>
        <label class="switch" :class="{ disabled: !wideGamut }">
          <input v-model="p3" type="checkbox" role="switch" :disabled="!wideGamut">
          Display P3 (OKLCH and OKLab)
        </label>
      </section>

      <section class="panel stage">
        <h2>{{ pickerName }}</h2>
        <ColorPickerDialog v-if="modal" :key="`dialog-${pickerName}`" label="Choose a color">
          <template #trigger>
            <span class="swatch" :style="{ background: swatch }"></span>
            Choose a color
          </template>
          <component :is="picker" v-model="model" v-bind="pickerProps" @change-end="finished = $event" />
        </ColorPickerDialog>
        <template v-else>
          <component :is="picker" :key="pickerName" v-model="model" v-bind="pickerProps" @change-end="finished = $event" />
          <HexColorInput v-if="formatId === 'hex'" v-model="model" class="hex-input" :alpha="alpha" prefixed />
        </template>
      </section>

      <section class="panel">
        <h2>Value</h2>
        <div class="preview" :style="{ '--color': swatch }"></div>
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

    <section class="panel">
      <h2>Code</h2>
      <pre><code>{{ code }}</code></pre>
    </section>
  </main>
</template>

<style>
body { margin: 0; background: #f4f5f7; color: #1f2430; font-family: Arial, sans-serif; }
main { max-width: 960px; margin: 0 auto; padding: 1.5rem; }
header { margin-bottom: 1.5rem; text-align: center; }
h1 { margin: 0; }
h2 { margin: 0 0 1rem; font-size: 1rem; }
.layout { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem; margin-bottom: 1rem; }
.panel { min-width: 0; padding: 1.25rem; border: 1px solid #dde0e6; border-radius: 12px; background: #fff; }
.stage { display: flex; flex-direction: column; align-items: center; gap: .75rem; }
.field { display: grid; gap: .25rem; margin-bottom: 1rem; }
.field select { padding: .4rem; font: inherit; }
.switch { display: flex; align-items: center; gap: .6rem; padding: .35rem 0; cursor: pointer; }
.switch.disabled { opacity: .5; cursor: default; }
.switch input { appearance: none; flex: none; width: 36px; height: 20px; margin: 0; border-radius: 10px; background: #b8bdc7; cursor: inherit; }
.switch input::before { content: ''; display: block; width: 16px; height: 16px; margin: 2px; border-radius: 50%; background: #fff; transition: transform .15s; }
.switch input:checked { background: #2563eb; }
.switch input:checked::before { transform: translateX(16px); }
.stage > button { display: flex; align-items: center; gap: .5rem; padding: .5rem .75rem; border: 1px solid #b8bdc7; border-radius: 8px; background: #fff; font: inherit; cursor: pointer; }
.swatch { width: 20px; height: 20px; border-radius: 4px; }
.hex-input { box-sizing: border-box; width: 220px; padding: .5rem; border: 1px solid #b8bdc7; border-radius: 8px; font: inherit; }
.preview { height: 64px; margin-bottom: 1rem; border-radius: 8px; background: linear-gradient(var(--color), var(--color)), conic-gradient(#bbb 25%, #eee 0 50%, #bbb 0 75%, #eee 0) 0 0 / 12px 12px; }
dl { margin: 0 0 1.25rem; }
dt { color: #667085; font-size: .75rem; }
dd { margin: 0 0 .5rem; font-family: monospace; overflow-wrap: anywhere; }
pre { margin: 0; overflow-x: auto; }
</style>
