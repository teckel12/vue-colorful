import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, defineComponent, h, nextTick, ref, type Component } from "vue";
import { ColorPickerDialog } from "../src/ColorPickerDialog";
import { createPicker } from "../src/createPicker";
import * as pickers from "../src/pickers";

describe("ColorPickerDialog", () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.open = false;
      this.dispatchEvent(new Event("close"));
    });
  });

  afterEach(() => { document.body.innerHTML = ""; });

  it("opens from its trigger and closes with focus restored", async () => {
    const wrapper = mount(ColorPickerDialog, {
      attachTo: document.body,
      slots: { default: "<p>Picker content</p>", trigger: "Pick" },
    });
    const trigger = wrapper.get("button");
    (trigger.element as HTMLElement).focus();
    await trigger.trigger("click");
    await nextTick();
    const dialog = document.querySelector("dialog")!;
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute("aria-label")).toBe("Choose a color");
    expect(dialog.textContent).toContain("Picker content");
    expect(dialog.querySelector("button")?.textContent).toBe("Close");
    (dialog.querySelector("button") as HTMLButtonElement).click();
    await nextTick();
    await nextTick();
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(trigger.element);
    expect(wrapper.emitted("update:open")).toEqual([[true], [false]]);
    wrapper.unmount();
  });

  it("updates the close button text and still closes the dialog", async () => {
    const wrapper = mount(ColorPickerDialog, {
      props: { closeLabel: "Done" },
      attachTo: document.body,
    });
    await wrapper.get("button").trigger("click");
    await nextTick();
    const dialog = document.querySelector("dialog")!;
    const button = dialog.querySelector("button")!;
    expect(button.textContent).toBe("Done");
    await wrapper.setProps({ closeLabel: "Apply" });
    expect(button.textContent).toBe("Apply");
    button.click();
    await nextTick();
    await nextTick();
    expect(dialog.open).toBe(false);
    expect(wrapper.emitted("update:open")).toEqual([[true], [false]]);
    wrapper.unmount();
  });

  it("reports native dialog dismissal in controlled mode", async () => {
    const wrapper = mount(ColorPickerDialog, { props: { open: true }, attachTo: document.body });
    await nextTick();
    const dialog = document.querySelector("dialog")!;
    expect(dialog.open).toBe(true);
    dialog.close();
    expect(wrapper.emitted("update:open")).toEqual([[false]]);
    wrapper.unmount();
  });

  it("supports a controlled trigger and the slot close callback", async () => {
    const wrapper = mount(ColorPickerDialog, {
      props: { open: false, label: "Color options" },
      slots: { default: ({ close }: { close: () => void }) => h("button", { onClick: close }, "Done") },
      attachTo: document.body,
    });
    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("update:open")).toEqual([[true]]);
    expect(document.querySelector("dialog")!.open).toBe(false);
    await wrapper.setProps({ open: true });
    await nextTick();
    const dialog = document.querySelector("dialog")!;
    expect(dialog.open).toBe(true);
    (dialog.querySelector("button") as HTMLButtonElement).click();
    expect(wrapper.emitted("update:open")).toEqual([[true], [false]]);
    await wrapper.setProps({ open: false });
    await nextTick();
    expect(dialog.open).toBe(false);
    wrapper.unmount();
  });

  it("handles unmount before an opening task runs", async () => {
    const wrapper = mount(ColorPickerDialog, { props: { open: true }, attachTo: document.body });
    wrapper.unmount();
    await nextTick();
    expect(HTMLDialogElement.prototype.showModal).not.toHaveBeenCalled();
  });

  it("closes and restores focus when removed while open", async () => {
    const external = document.createElement("button");
    document.body.appendChild(external);
    external.focus();
    const wrapper = mount(ColorPickerDialog, { props: { open: true }, attachTo: document.body });
    await nextTick();
    const close = vi.spyOn(HTMLDialogElement.prototype, "close").mockImplementation(function (this: HTMLDialogElement) {
      this.open = false;
    });
    wrapper.unmount();
    expect(close).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(external);
  });

  it("opens without attempting to restore focus to a non-HTML element", async () => {
    const active = vi.spyOn(document, "activeElement", "get").mockReturnValue(document.createElementNS("http://www.w3.org/2000/svg", "svg"));
    const wrapper = mount(ColorPickerDialog, { props: { open: true }, attachTo: document.body });
    await nextTick();
    expect(document.querySelector("dialog")?.open).toBe(true);
    active.mockRestore();
    wrapper.unmount();
  });

  it.each([
    [pickers.HexColorPicker, "#ff0000", "#00ff00", "#00ff00"],
    [pickers.HexAlphaColorPicker, "#ff000080", "#00ff0080", "#00ff0080"],
    [pickers.RgbColorPicker, { r: 255, g: 0, b: 0 }, "rgb(0, 255, 0)", { r: 0, g: 255, b: 0 }],
    [pickers.RgbaColorPicker, { r: 255, g: 0, b: 0, a: 0.5 }, "rgba(0, 255, 0, 0.5)", { r: 0, g: 255, b: 0, a: 0.5 }],
    [pickers.RgbStringColorPicker, "rgb(255, 0, 0)", "rgb(0, 255, 0)", "rgb(0, 255, 0)"],
    [pickers.RgbaStringColorPicker, "rgba(255, 0, 0, 0.5)", "rgba(0, 255, 0, 0.5)", "rgba(0, 255, 0, 0.5)"],
    [pickers.HslColorPicker, { h: 0, s: 100, l: 50 }, "hsl(120, 100%, 50%)", { h: 120, s: 100, l: 50 }],
    [pickers.HslaColorPicker, { h: 0, s: 100, l: 50, a: 0.5 }, "hsla(120, 100%, 50%, 0.5)", { h: 120, s: 100, l: 50, a: 0.5 }],
    [pickers.HslStringColorPicker, "hsl(0, 100%, 50%)", "hsl(120, 100%, 50%)", "hsl(120, 100%, 50%)"],
    [pickers.HslaStringColorPicker, "hsla(0, 100%, 50%, 0.5)", "hsla(120, 100%, 50%, 0.5)", "hsla(120, 100%, 50%, 0.5)"],
    [pickers.HsvColorPicker, { h: 0, s: 100, v: 100 }, "hsv(120, 100%, 100%)", { h: 120, s: 100, v: 100 }],
    [pickers.HsvaColorPicker, { h: 0, s: 100, v: 100, a: 0.5 }, "hsva(120, 100%, 100%, 0.5)", { h: 120, s: 100, v: 100, a: 0.5 }],
    [pickers.HsvStringColorPicker, "hsv(0, 100%, 100%)", "hsv(120, 100%, 100%)", "hsv(120, 100%, 100%)"],
    [pickers.HsvaStringColorPicker, "hsva(0, 100%, 100%, 0.5)", "hsva(120, 100%, 100%, 0.5)", "hsva(120, 100%, 100%, 0.5)"],
    [pickers.OklchColorPicker, { l: 0.5, c: 0.1, h: 0 }, "oklch(0.6 0.1 120)", { l: 0.6, c: 0.1, h: 120 }],
    [pickers.OklchaColorPicker, { l: 0.5, c: 0.1, h: 0, a: 0.5 }, "oklch(0.6 0.1 120 / 0.5)", { l: 0.6, c: 0.1, h: 120, a: 0.5 }],
    [pickers.OklchStringColorPicker, "oklch(0.5 0.1 0)", "oklch(0.6 0.1 120)", "oklch(0.6 0.1 120)"],
    [pickers.OklchaStringColorPicker, "oklch(0.5 0.1 0 / 0.5)", "oklch(0.6 0.1 120 / 0.5)", "oklch(0.6 0.1 120 / 0.5)"],
    [pickers.OklabColorPicker, { l: 0.5, a: 0.1, b: 0.1 }, "oklab(0.6 0.1 0.1)", { l: 0.6, a: 0.1, b: 0.1 }],
    [pickers.OklabaColorPicker, { l: 0.5, a: 0.1, b: 0.1, alpha: 0.5 }, "oklab(0.6 0.1 0.1 / 0.5)", { l: 0.6, a: 0.1, b: 0.1, alpha: 0.5 }],
    [pickers.OklabStringColorPicker, "oklab(0.5 0.1 0.1)", "oklab(0.6 0.1 0.1)", "oklab(0.6 0.1 0.1)"],
    [pickers.OklabaStringColorPicker, "oklab(0.5 0.1 0.1 / 0.5)", "oklab(0.6 0.1 0.1 / 0.5)", "oklab(0.6 0.1 0.1 / 0.5)"],
  ] as const)("automatically edits the value of %s", async (picker, initial, text, expected) => {
    const color = ref<unknown>(initial);
    const App = defineComponent(() => () => h(ColorPickerDialog, {}, {
      default: () => h(picker as Component, {
        showInput: true,
        modelValue: color.value,
        "onUpdate:modelValue": (value: unknown) => { color.value = value; },
      }),
    }));
    const wrapper = mount(App, { attachTo: document.body });
    await nextTick();
    const input = document.querySelector<HTMLInputElement>(".vue-colorful__actions input")!;
    expect(input).not.toBeNull();
    expect(input.value).not.toBe("");
    input.value = text;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    expect(color.value).toEqual(expected);
    expect(input.getAttribute("aria-invalid")).toBeNull();
    wrapper.unmount();
  });

  it("preserves incomplete edits, syncs external changes, and emits completed changes", async () => {
    const color = ref("#ff000080");
    const changes: string[] = [];
    const ends: string[] = [];
    const wrapper = mount(defineComponent(() => () => h(ColorPickerDialog, {}, {
      default: () => h(pickers.HexAlphaColorPicker, {
        showInput: true,
        modelValue: color.value,
        "onUpdate:modelValue": (value: string) => { color.value = value; },
        onChange: (value: string) => changes.push(value),
        onChangeEnd: (value: string) => ends.push(value),
      }),
    })), { attachTo: document.body });
    const input = document.querySelector<HTMLInputElement>(".vue-colorful__actions input")!;
    input.value = "12";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(color.value).toBe("#ff000080");
    input.value = "123";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    expect(input.value).toBe("123");
    expect(color.value).toBe("#123f");
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await nextTick();
    expect(input.value).toBe("#123f");
    expect(changes).toEqual(["#123f"]);
    expect(ends).toEqual(["#123f"]);
    input.value = "abcdef";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    expect(input.value).toBe("abcdef");
    expect(color.value).toBe("#abcdefff");
    color.value = "#abcdef80";
    await nextTick();
    expect(input.value).toBe("#abcdef80");
    color.value = "#ff000080";
    await nextTick();
    const hue = document.querySelector<HTMLInputElement>(".vue-colorful__hue")!;
    hue.value = "120";
    hue.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    expect(input.value).toBe("#00ff0080");
    wrapper.unmount();
  });

  it("rejects malformed, mismatched and unsupported transparent values without changing the model", async () => {
    const color = ref({ r: 255, g: 0, b: 0 });
    const wrapper = mount(defineComponent(() => () => h(ColorPickerDialog, {}, {
      default: () => h(pickers.RgbColorPicker, {
        showInput: true,
        modelValue: color.value,
        "onUpdate:modelValue": (value: typeof color.value) => { color.value = value; },
      }),
    })), { attachTo: document.body });
    const input = document.querySelector<HTMLInputElement>(".vue-colorful__actions input")!;
    expect(input.value).toBe("rgb(255, 0, 0)");
    for (const text of ["rgb(256, 0, 0)", "hsl(0, 100%, 50%)", "#ff0000", "rgba(255, 0, 0, 0.5)"]) {
      input.value = text;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      await nextTick();
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(color.value).toEqual({ r: 255, g: 0, b: 0 });
    }
    wrapper.unmount();
  });

  it.each([
    [pickers.RgbaColorPicker, { r: 1, g: 2, b: 3 }, "rgba(1, 2, 3, 1)"],
    [pickers.HslaColorPicker, { h: 0, s: 100, l: 50 }, "hsla(0, 100%, 50%, 1)"],
    [pickers.HsvaColorPicker, { h: 0, s: 100, v: 100 }, "hsva(0, 100%, 100%, 1)"],
    [pickers.OklchaColorPicker, { l: 0.5, c: 0.1, h: 0 }, "oklch(0.5 0.1 0 / 1)"],
    [pickers.OklabaColorPicker, { l: 0.5, a: 0.1, b: 0.1 }, "oklab(0.5 0.1 0.1 / 1)"],
  ] as const)("displays the default opacity for %s", (picker, value, expected) => {
    const wrapper = mount(defineComponent(() => () => h(ColorPickerDialog, {}, {
      default: () => h(picker as Component, { modelValue: value, showInput: true }),
    })), { attachTo: document.body });
    expect(document.querySelector<HTMLInputElement>(".vue-colorful__actions input")?.value).toBe(expected);
    wrapper.unmount();
  });

  it("surfaces unexpected value parser errors", async () => {
    const failure = new Error("Unexpected parser failure");
    const BrokenPicker = createPicker("BrokenPicker", false, false,
      () => ({ h: 0, s: 0, v: 0, a: 1 }), value => String(value.h),
      { label: "Color", format: value => value, parse: () => { throw failure; } },
    );
    const errors: unknown[] = [];
    const wrapper = mount(defineComponent(() => () => h(ColorPickerDialog, {}, {
      default: () => h(BrokenPicker, { modelValue: "0", showInput: true }),
    })), { attachTo: document.body, global: { config: { errorHandler: error => { errors.push(error); } } } });
    const input = document.querySelector<HTMLInputElement>(".vue-colorful__actions input")!;
    input.value = "broken";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    expect(errors).toContain(failure);
    wrapper.unmount();
  });

  it("tracks the first picker and replaces its field when the picker is removed", async () => {
    const showFirst = ref(true);
    const wrapper = mount(defineComponent(() => () => h(ColorPickerDialog, {}, {
      default: () => [
        showFirst.value ? h(pickers.HexColorPicker, { modelValue: "#123456", showInput: true }) : null,
        h(pickers.RgbColorPicker, { modelValue: { r: 1, g: 2, b: 3 }, showInput: true }),
      ],
    })), { attachTo: document.body });
    const field = () => document.querySelector<HTMLInputElement>(".vue-colorful__actions input");
    expect(field()?.value).toBe("#123456");
    showFirst.value = false;
    await nextTick();
    await nextTick();
    expect(field()?.value).toBe("rgb(1, 2, 3)");
    wrapper.unmount();
  });

  it("shows a value field inline or in a dialog only when requested", async () => {
    const color = ref({ r: 255, g: 0, b: 0 });
    const showInput = ref(false);
    const picker = () => h(pickers.RgbColorPicker, {
      modelValue: color.value,
      showInput: showInput.value,
      "onUpdate:modelValue": (value: typeof color.value) => { color.value = value; },
    });
    const wrapper = mount(defineComponent(() => () => picker()));
    expect(wrapper.find(".vue-colorful__value").exists()).toBe(false);
    showInput.value = true;
    await nextTick();
    const input = wrapper.get<HTMLInputElement>(".vue-colorful > .vue-colorful__value");
    await input.setValue("rgb(0, 255, 0)");
    expect(color.value).toEqual({ r: 0, g: 255, b: 0 });

    const modal = mount(defineComponent(() => () => h(ColorPickerDialog, {}, { default: picker })),
      { attachTo: document.body });
    await nextTick();
    expect(document.querySelectorAll(".vue-colorful__value")).toHaveLength(1);
    expect(document.querySelector(".vue-colorful__actions .vue-colorful__value")).not.toBeNull();
    showInput.value = false;
    await nextTick();
    expect(document.querySelector(".vue-colorful__value")).toBeNull();
    modal.unmount();
  });

  it("renders the automatic value field during SSR", async () => {
    const context: { teleports?: Record<string, string> } = {};
    const app = createSSRApp({
      render: () => h(ColorPickerDialog, {}, {
        default: () => h(pickers.HexColorPicker, { modelValue: "#123456", showInput: true }),
      }),
    });
    await renderToString(app, context);
    expect(context.teleports?.body).toContain('value="#123456"');
  });
});
