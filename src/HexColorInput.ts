import { computed, defineComponent, h, ref, watch } from "vue";

export const HexColorInput = /* @__PURE__ */ defineComponent({
  name: "HexColorInput",
  props: {
    modelValue: { type: String, required: true },
    alpha: Boolean,
    prefixed: Boolean,
  },
  emits: { "update:modelValue": (_color: string) => true },
  setup(props, { emit }) {
    const digits = (value: string) => value.replace(/^#/, "");
    const input = ref(digits(props.modelValue));
    watch(() => props.modelValue, value => { input.value = digits(value); });
    const valid = computed(() => (props.alpha
      ? /^(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i
      : /^(?:[\da-f]{3}|[\da-f]{6})$/i).test(input.value));
    return () => h("input", {
      type: "text",
      "aria-label": "Hex color",
      "aria-invalid": input.value.length > 0 && !valid.value ? "true" : undefined,
      value: `${props.prefixed ? "#" : ""}${input.value}`,
      onInput: (event: Event) => {
        input.value = digits((event.target as HTMLInputElement).value);
        if (valid.value) emit("update:modelValue", `#${input.value}`);
      },
    });
  },
});
