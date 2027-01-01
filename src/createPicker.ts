import { computed, defineComponent, h, inject, nextTick, onBeforeUnmount, ref, shallowRef, toRaw, watch, type PropType } from "vue";
import { dialogContextKey } from "./dialogContext";
import { PickerControls, type Hsva } from "./PickerControls";

export type RgbSpace = "srgb" | "display-p3";

export interface ValueEditor<T> {
  label: string;
  format: (value: T) => string;
  parse: (text: string) => T;
}

export function createPicker<T>(
  name: string,
  alpha: boolean,
  wideGamut: boolean,
  decode: (value: T, space: RgbSpace) => Hsva,
  encode: (value: Hsva, space: RgbSpace) => T,
  editor: ValueEditor<T>,
) {
  return defineComponent({
    name,
    props: {
      modelValue: { type: [String, Object] as PropType<T>, required: true },
      showSaturationBrightness: Boolean,
      showLabels: Boolean,
      showInput: Boolean,
      gamut: { type: String as PropType<"srgb" | "p3">, default: "srgb",
        validator: (value: string) => value === "srgb" || value === "p3" },
    },
    emits: {
      "update:modelValue": (_color: T) => true,
      change: (_color: T) => true,
      changeEnd: (_color: T) => true,
    },
    setup(props, { emit }) {
      const previousHue = ref(0);
      let hueEndpoint: 0 | 360 | undefined;
      const previousSaturation = ref(0);
      const space = computed<RgbSpace>(() => props.gamut === "p3" && wideGamut ? "display-p3" : "srgb");
      // Preserve control coordinates while the parent echoes a quantized color.
      const lastSelection = shallowRef<{ color: Hsva; output: string; space: RgbSpace }>();
      watch([() => editor.format(props.modelValue), space], ([value, currentSpace]) => {
        if (lastSelection.value && (lastSelection.value.output !== value || lastSelection.value.space !== currentSpace)) {
          lastSelection.value = undefined;
        }
      }, { flush: "sync" });
      const color = computed<Hsva>(() => {
        const selected = lastSelection.value;
        if (selected && selected.space === space.value && selected.output === editor.format(props.modelValue)) return selected.color;
        const c = decode(props.modelValue, space.value);
        if (c.s > 0.0001 && c.v > 0.0001) {
          // Both ends of the hue slider represent red; preserve the selected end.
          if (c.h < 0.5 || c.h >= 359.5) previousHue.value = hueEndpoint ?? c.h;
          else {
            hueEndpoint = undefined;
            previousHue.value = c.h;
          }
        }
        if (c.v > 0.0001) previousSaturation.value = c.s;
        return { h: previousHue.value,
          s: c.v < 0.0001 ? previousSaturation.value : c.s, v: c.v, a: c.a };
      });
      function output(value: Hsva, end: boolean) {
        hueEndpoint = value.h === 0 || value.h === 360 ? value.h : undefined;
        previousHue.value = value.h;
        previousSaturation.value = value.s;
        const result = encode(value, space.value);
        if (end) emit("changeEnd", result);
        else {
          lastSelection.value = { color: value, output: editor.format(result), space: space.value };
          emit("update:modelValue", result);
          emit("change", result);
        }
      }
      const ValueField = defineComponent({
        setup() {
          const text = ref(editor.format(props.modelValue));
          const invalid = ref(false);
          let lastOutput: T | undefined;
          watch(() => props.modelValue, value => {
            if (lastOutput === undefined || toRaw(value) !== toRaw(lastOutput)) text.value = editor.format(value);
            lastOutput = undefined;
            invalid.value = false;
          }, { deep: true });

          function parse() {
            try {
              const value = editor.parse(text.value);
              invalid.value = false;
              return { valid: true as const, value };
            } catch (error) {
              if (!(error instanceof TypeError) && !(error instanceof RangeError)) throw error;
              invalid.value = true;
              return { valid: false as const };
            }
          }

          return () => props.showInput ? h("input", {
            class: "vue-colorful__value",
            type: "text",
            "aria-label": editor.label,
            "aria-invalid": invalid.value ? "true" : undefined,
            value: text.value,
            onInput: (event: Event) => {
              text.value = (event.target as HTMLInputElement).value;
              const result = parse();
              if (result.valid) {
                lastOutput = result.value;
                emit("update:modelValue", result.value);
                emit("change", result.value);
                void nextTick(() => { lastOutput = undefined; });
              }
            },
            onChange: () => {
              const result = parse();
              if (result.valid) {
                text.value = editor.format(result.value);
                emit("changeEnd", result.value);
              }
            },
          }) : null;
        },
      });
      // A dialog shows the field beside its Close button, so it is not repeated inline.
      const dialog = inject(dialogContextKey, undefined);
      if (dialog) onBeforeUnmount(dialog.registerValueField(ValueField));
      return () => h(PickerControls, {
        color: color.value, alpha, gamut: space.value, showSaturationBrightness: props.showSaturationBrightness,
        showLabels: props.showLabels,
        onChange: (value: Hsva) => output(value, false),
        onChangeEnd: (value: Hsva) => output(value, true),
      }, { default: () => dialog ? null : h(ValueField) });
    },
  });
}
