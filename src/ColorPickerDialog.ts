import { defineComponent, h, nextTick, onBeforeUnmount, onMounted, ref, Teleport, watch } from "vue";

/**
 * An optionally controlled modal wrapper. The default slot receives a close function.
 */
export const ColorPickerDialog = /* @__PURE__ */ defineComponent({
  name: "ColorPickerDialog",
  props: {
    open: { type: Boolean, default: undefined },
    label: { type: String, default: "Choose a color" },
  },
  emits: { "update:open": (_open: boolean) => true },
  setup(props, { emit, slots }) {
    const dialog = ref<HTMLDialogElement>();
    const localOpen = ref(false);
    let opener: HTMLElement | null = null;
    let mounted = false;

    function setOpen(value: boolean) {
      localOpen.value = value;
      emit("update:open", value);
    }

    async function sync() {
      await nextTick();
      const element = dialog.value;
      if (!mounted || !element) return;
      const desired = props.open ?? localOpen.value;
      if (desired && !element.open) {
        opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        element.showModal();
      } else if (!desired && element.open) {
        element.close();
      }
    }

    function closed() {
      if (props.open ?? localOpen.value) setOpen(false);
      opener?.focus();
      opener = null;
    }

    watch(() => props.open ?? localOpen.value, sync);
    onMounted(() => { mounted = true; void sync(); });
    onBeforeUnmount(() => {
      mounted = false;
      if (dialog.value?.open) dialog.value.close();
      opener?.focus();
    });

    return () => [
      h("button", {
        type: "button",
        "aria-haspopup": "dialog",
        "aria-expanded": props.open ?? localOpen.value,
        onClick: () => setOpen(true),
      }, slots.trigger?.() ?? props.label),
      h(Teleport, { to: "body" }, [
        h("dialog", {
          ref: dialog,
          class: "vue-colorful__dialog",
          "aria-label": props.label,
          onClose: closed,
        }, [
          slots.default?.({ close: () => setOpen(false) }),
          h("div", { class: "vue-colorful__actions" }, [
            h("button", { type: "button", onClick: () => setOpen(false) }, "Close"),
          ]),
        ]),
      ]),
    ];
  },
});
