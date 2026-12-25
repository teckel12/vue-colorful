import { defineComponent, h, type PropType } from "vue";
import { hsvRgb } from "./rgb";

export interface Hsva {
  h: number;
  s: number;
  v: number;
  a: number;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export const PickerControls = defineComponent({
  name: "PickerControls",
  props: {
    color: { type: Object as PropType<Hsva>, required: true },
    alpha: Boolean,
    gamut: { type: String as PropType<"srgb" | "display-p3">, default: "srgb" },
  },
  emits: {
    change: (_color: Hsva) => true,
    changeEnd: (_color: Hsva) => true,
  },
  setup(props, { emit }) {
    let activePointer: number | null = null;
    let last: Hsva | undefined;

    function move(event: PointerEvent) {
      if (event.pointerId !== activePointer) return;
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      last = {
        ...props.color,
        s: Math.round(clamp((event.clientX - rect.left) / rect.width, 0, 1) * 100),
        v: Math.round((1 - clamp((event.clientY - rect.top) / rect.height, 0, 1)) * 100),
      };
      emit("change", last);
    }

    function start(event: PointerEvent) {
      if (event.button !== 0 || activePointer !== null) return;
      activePointer = event.pointerId;
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      move(event);
    }

    function end(event: PointerEvent) {
      if (event.pointerId !== activePointer) return;
      activePointer = null;
      if (last) emit("changeEnd", last);
      last = undefined;
    }

    function control(label: string, key: keyof Hsva, max: number, step = 1) {
      return h("label", { class: "vue-colorful__control" }, [
        h("span", label),
        h("input", {
          type: "range",
          min: 0,
          max,
          step,
          value: props.color[key],
          onInput: (event: Event) => {
            const value = Number((event.target as HTMLInputElement).value);
            emit("change", { ...props.color, [key]: value });
          },
          onChange: (event: Event) => {
            const value = Number((event.target as HTMLInputElement).value);
            emit("changeEnd", { ...props.color, [key]: value });
          },
        }),
      ]);
    }

    return () => h("div", { class: "vue-colorful", role: "group", "aria-label": "Color controls" }, [
      h("div", {
        class: "vue-colorful__area",
        style: { backgroundColor: props.gamut === "display-p3"
          ? [`hsl(${props.color.h}, 100%, 50%)`, `color(display-p3 ${hsvRgb(props.color.h, 1, 1).join(" ")})`]
          : `hsl(${props.color.h}, 100%, 50%)` },
        "aria-hidden": "true",
        onPointerdown: start,
        onPointermove: move,
        onPointerup: end,
        onPointercancel: end,
        onLostpointercapture: end,
      }, [
        h("span", {
          class: "vue-colorful__pointer",
          style: { left: `${props.color.s}%`, top: `${100 - props.color.v}%` },
        }),
      ]),
      control("Hue", "h", 360),
      control("Saturation", "s", 100),
      control("Brightness", "v", 100),
      props.alpha ? control("Opacity", "a", 1, 0.01) : null,
    ]);
  },
});
