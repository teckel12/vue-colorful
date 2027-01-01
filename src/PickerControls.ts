import { defineComponent, h, type PropType } from "vue";
import { hsvRgb, type RgbChannels } from "./rgb";

export interface Hsva {
  h: number;
  s: number;
  v: number;
  a: number;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const cssColor = (channels: RgbChannels, p3: boolean, alpha = 1) => {
  const components = channels.map(channel => Number((p3 ? channel : channel * 255).toFixed(p3 ? 5 : 3))).join(" ");
  return `${p3 ? "color(display-p3 " : "rgb("}${components}${alpha === 1 ? "" : ` / ${alpha}`})`;
};

export const PickerControls = defineComponent({
  name: "PickerControls",
  props: {
    color: { type: Object as PropType<Hsva>, required: true },
    alpha: Boolean,
    showSaturationBrightness: Boolean,
    showLabels: Boolean,
    gamut: { type: String as PropType<"srgb" | "display-p3">, default: "srgb" },
  },
  emits: {
    change: (_color: Hsva) => true,
    changeEnd: (_color: Hsva) => true,
  },
  setup(props, { emit, slots }) {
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

    function channelStyle(key: "s" | "v" | "a") {
      const { h, s, v, a } = props.color;
      const saturation = s / 100, brightness = v / 100;
      const selected = hsvRgb(h, saturation, brightness);
      const start = key === "a" ? selected : hsvRgb(h, key === "s" ? 0 : saturation, key === "v" ? 0 : brightness);
      const end = key === "a" ? selected : hsvRgb(h, key === "s" ? 1 : saturation, key === "v" ? 1 : brightness);
      const declarations = (p3: boolean) => ({
        background: key === "a"
          ? `background-image:linear-gradient(to right, ${cssColor(selected, p3, 0)}, ${cssColor(selected, p3)}),var(--vue-colorful-checkerboard);`
          : `background-image:linear-gradient(to right, ${cssColor(start, p3)}, ${cssColor(end, p3)});`,
        color: `color:${cssColor(selected, p3, key === "a" ? a : 1)};`,
      });
      const srgb = declarations(false);
      const p3 = props.gamut === "display-p3" ? declarations(true) : undefined;
      return { background: srgb.background + (p3?.background ?? ""), color: srgb.color + (p3?.color ?? "") };
    }

    function valueLabel(key: keyof Hsva) {
      const value = props.color[key];
      return key === "h" ? `${Math.round(value)}°` : `${Math.round(value * (key === "a" ? 100 : 1))}%`;
    }

    function pointerColor() {
      const { h, s, v } = props.color;
      const selected = hsvRgb(h, s / 100, v / 100);
      return `background-color:${cssColor(selected, false)};` + (props.gamut === "display-p3"
        ? `background-color:${cssColor(selected, true)};`
        : "");
    }

    function control(label: string, key: keyof Hsva, max: number, step = 1, visuallyHidden = false) {
      const style = key === "h" ? undefined : channelStyle(key);
      const kind = key === "h" ? "hue" : key === "a" ? "opacity" : "channel";
      return h("label", { class: ["vue-colorful__control", {
        "vue-colorful__control--visually-hidden": visuallyHidden,
        "vue-colorful__control--hide-label": !props.showLabels,
      }] }, [
        h("input", {
          type: "range",
          "aria-label": label,
          class: `vue-colorful__${kind}`,
          style: key === "h" ? { color: `hsl(${props.color.h}, 100%, 50%)` } : style?.color,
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
        h("span", label),
        h("output", { class: "vue-colorful__value-label", "aria-hidden": "true" }, valueLabel(key)),
        h("span", { class: ["vue-colorful__track", `vue-colorful__track--${kind}`], style: style?.background, "aria-hidden": "true" }),
      ]);
    }

    return () => h("div", {
      class: ["vue-colorful", { "vue-colorful--show-labels": props.showLabels }],
      role: "group",
      "aria-label": "Color controls",
    }, [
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
          style: `left:${props.color.s}%;top:${100 - props.color.v}%;${pointerColor()}`,
        }),
      ]),
      control("Hue", "h", 360),
      control("Saturation", "s", 100, 1, !props.showSaturationBrightness),
      control("Brightness", "v", 100, 1, !props.showSaturationBrightness),
      props.alpha ? control("Opacity", "a", 1, 0.01) : null,
      slots.default?.(),
    ]);
  },
});
