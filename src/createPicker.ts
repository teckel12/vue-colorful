import { computed, defineComponent, h, ref, type PropType } from "vue";
import { PickerControls, type Hsva } from "./PickerControls";

export type RgbSpace = "srgb" | "display-p3";

export function createPicker<T>(
  name: string,
  alpha: boolean,
  wideGamut: boolean,
  decode: (value: T, space: RgbSpace) => Hsva,
  encode: (value: Hsva, space: RgbSpace) => T,
) {
  return defineComponent({
    name,
    props: {
      modelValue: { type: [String, Object] as PropType<T>, required: true },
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
      const previousSaturation = ref(0);
      const space = computed<RgbSpace>(() => props.gamut === "p3" && wideGamut ? "display-p3" : "srgb");
      const color = computed<Hsva>(() => {
        const c = decode(props.modelValue, space.value);
        if (c.s > 0.0001 && c.v > 0.0001) previousHue.value = c.h;
        if (c.v > 0.0001) previousSaturation.value = c.s;
        return { h: c.s < 0.0001 || c.v < 0.0001 ? previousHue.value : c.h,
          s: c.v < 0.0001 ? previousSaturation.value : c.s, v: c.v, a: c.a };
      });
      function output(value: Hsva, end: boolean) {
        previousHue.value = value.h;
        previousSaturation.value = value.s;
        const result = encode(value, space.value);
        if (end) emit("changeEnd", result);
        else {
          emit("update:modelValue", result);
          emit("change", result);
        }
      }
      return () => h(PickerControls, {
        color: color.value, alpha, gamut: space.value,
        onChange: (value: Hsva) => output(value, false),
        onChangeEnd: (value: Hsva) => output(value, true),
      });
    },
  });
}
