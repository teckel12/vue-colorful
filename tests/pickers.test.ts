import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref, type Component } from "vue";
import * as pickers from "../src/pickers";
import { toRgba } from "../src/color";

describe("format pickers", () => {
  const cases = [
    [pickers.HexColorPicker, "#ff0000", "#00ff00"],
    [pickers.HexAlphaColorPicker, "#ff000080", "#00ff0080"],
    [pickers.RgbColorPicker, { r: 255, g: 0, b: 0 }, { r: 0, g: 255, b: 0 }],
    [pickers.RgbaColorPicker, { r: 255, g: 0, b: 0, a: 0.5 }, { r: 0, g: 255, b: 0, a: 0.5 }],
    [pickers.RgbStringColorPicker, "rgb(255, 0, 0)", "rgb(0, 255, 0)"],
    [pickers.RgbaStringColorPicker, "rgba(255, 0, 0, 0.5)", "rgba(0, 255, 0, 0.5)"],
    [pickers.HslColorPicker, { h: 0, s: 100, l: 50 }, { h: 120, s: 100, l: 50 }],
    [pickers.HslaColorPicker, { h: 0, s: 100, l: 50, a: 0.5 }, { h: 120, s: 100, l: 50, a: 0.5 }],
    [pickers.HslStringColorPicker, "hsl(0, 100%, 50%)", "hsl(120, 100%, 50%)"],
    [pickers.HslaStringColorPicker, "hsla(0, 100%, 50%, 0.5)", "hsla(120, 100%, 50%, 0.5)"],
    [pickers.HsvColorPicker, { h: 0, s: 100, v: 100 }, { h: 120, s: 100, v: 100 }],
    [pickers.HsvaColorPicker, { h: 0, s: 100, v: 100, a: 0.5 }, { h: 120, s: 100, v: 100, a: 0.5 }],
    [pickers.HsvStringColorPicker, "hsv(0, 100%, 100%)", "hsv(120, 100%, 100%)"],
    [pickers.HsvaStringColorPicker, "hsva(0, 100%, 100%, 0.5)", "hsva(120, 100%, 100%, 0.5)"],
  ] as const;

  it.each(cases)("emits the correct value from %s", async (component, input, expected) => {
    const wrapper = mount(component as Component, { props: { modelValue: input } });
    await wrapper.find("input").setValue("120");
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual([expected]);
    expect(wrapper.emitted("change")?.[0]).toEqual([expected]);
    expect(wrapper.emitted("changeEnd")?.[0]).toEqual([expected]);
  });

  it("keeps saturation and brightness accessible and can show them persistently", async () => {
    const wrapper = mount(pickers.HexAlphaColorPicker, {
      props: { modelValue: "#ff000080" },
      attachTo: document.body,
    });
    const labels = wrapper.findAll("label");
    expect(labels.map(label => label.get("span").text())).toEqual(["Hue", "Saturation", "Brightness", "Opacity"]);
    expect(labels.map(label => label.classes().includes("vue-colorful__control--visually-hidden")))
      .toEqual([false, true, true, false]);
    const saturation = labels[1].get("input");
    saturation.element.focus();
    expect(document.activeElement).toBe(saturation.element);
    await saturation.setValue("50");
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual(["#ff808080"]);

    await wrapper.setProps({ showSaturationBrightness: true });
    expect(wrapper.findAll(".vue-colorful__control--visually-hidden")).toHaveLength(0);
    await wrapper.setProps({ showSaturationBrightness: false });
    expect(wrapper.findAll(".vue-colorful__control--visually-hidden")).toHaveLength(2);
    wrapper.unmount();
  });

  it("hides slider labels by default and shows them without removing accessible names or controls", async () => {
    const wrapper = mount(pickers.HexAlphaColorPicker, {
      props: { modelValue: "#ff000080", showSaturationBrightness: true },
    });
    expect(wrapper.findAll("label.vue-colorful__control--hide-label")).toHaveLength(4);
    expect(wrapper.findAll("label span:not(.vue-colorful__track)").map(label => label.text()))
      .toEqual(["Hue", "Saturation", "Brightness", "Opacity"]);
    expect(wrapper.findAll("label input").map(input => input.attributes("aria-label")))
      .toEqual(["Hue", "Saturation", "Brightness", "Opacity"]);
    await wrapper.find("input").setValue("120");
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual(["#00ff0080"]);
    await wrapper.setProps({ showLabels: true });
    expect(wrapper.findAll("label.vue-colorful__control--hide-label")).toHaveLength(0);
    await wrapper.setProps({ showLabels: false });
    expect(wrapper.findAll("label.vue-colorful__control--hide-label")).toHaveLength(4);
  });

  it("keeps hue while editing black", async () => {
    const wrapper = mount(pickers.HexColorPicker, { props: { modelValue: "#000000" } });
    await wrapper.findAll("input")[0].setValue("120");
    await wrapper.findAll("input")[1].setValue("100");
    await wrapper.findAll("input")[2].setValue("100");
    const emitted = wrapper.emitted("update:modelValue") ?? [];
    expect(emitted[emitted.length - 1]).toEqual(["#00ff00"]);
  });

  it.each([
    [pickers.HexColorPicker, "#030000", "#030202", "#00ff00"],
    [pickers.RgbColorPicker, { r: 3, g: 0, b: 0 }, { r: 3, g: 2, b: 2 }, { r: 0, g: 255, b: 0 }],
  ] as const)("keeps low-brightness saturation controls smooth in %s", async (component, initial, expected, external) => {
    const color = ref<unknown>(initial);
    const wrapper = mount(defineComponent({
      setup: () => () => h(component as Component, {
        modelValue: color.value,
        showSaturationBrightness: true,
        "onUpdate:modelValue": (value: unknown) => {
          color.value = value && typeof value === "object" ? { ...value } : value;
        },
      }),
    }));
    const saturation = wrapper.get<HTMLInputElement>('input[aria-label="Saturation"]');
    const pointer = wrapper.get<HTMLElement>(".vue-colorful__pointer");

    for (const value of [20, 21, 22, 40]) {
      await saturation.setValue(String(value));
      expect(saturation.element.value).toBe(String(value));
      expect(pointer.element.style.left).toBe(`${value}%`);
    }
    expect(color.value).toEqual(expected);

    await wrapper.get<HTMLInputElement>(".vue-colorful__hue").setValue("120");
    expect(saturation.element.value).toBe("40");
    expect(pointer.element.style.left).toBe("40%");

    color.value = external;
    await nextTick();
    expect(saturation.element.value).toBe("100");
    expect(pointer.element.style.left).toBe("100%");
    expect(wrapper.get<HTMLInputElement>(".vue-colorful__hue").element.value).toBe("120");

    color.value = expected;
    await nextTick();
    expect(Number(saturation.element.value)).toBeCloseTo(100 / 3);
    expect(parseFloat(pointer.element.style.left)).toBeCloseTo(100 / 3);
  });

  it("keeps the area pointer at the selected low-brightness position after dragging", async () => {
    const color = ref("#030000");
    const changeEnd = vi.fn();
    const wrapper = mount(defineComponent({
      setup: () => () => h(pickers.HexColorPicker, {
        modelValue: color.value,
        "onUpdate:modelValue": (value: string) => { color.value = value; },
        onChangeEnd: changeEnd,
      }),
    }));
    const area = wrapper.get<HTMLElement>(".vue-colorful__area");
    const pointer = wrapper.get<HTMLElement>(".vue-colorful__pointer");
    area.element.setPointerCapture = vi.fn();
    area.element.getBoundingClientRect = () => ({
      left: 0, top: 0, width: 100, height: 100,
      right: 100, bottom: 100, x: 0, y: 0, toJSON: () => ({}),
    });
    for (const [type, x] of [["pointerdown", 20], ["pointermove", 21], ["pointermove", 40], ["pointerup", 40]] as const) {
      const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: 99 });
      Object.defineProperty(event, "pointerId", { value: 1 });
      area.element.dispatchEvent(event);
      await nextTick();
      expect(pointer.element.style.left).toBe(`${x}%`);
      expect(pointer.element.style.top).toBe("99%");
    }
    expect(color.value).toBe("#030202");
    expect(changeEnd).toHaveBeenCalledWith("#030202");
  });

  it.each([
    [pickers.HexColorPicker, "#00ffff"],
    [pickers.RgbaColorPicker, { r: 0, g: 255, b: 255, a: 0.5 }],
    [pickers.HslColorPicker, { h: 180, s: 100, l: 50 }],
    [pickers.HsvColorPicker, { h: 180, s: 100, v: 100 }],
    [pickers.OklchColorPicker, { l: 0.9, c: 0.15455, h: 194.769 }],
    [pickers.OklabColorPicker, { l: 0.9, a: -0.15, b: -0.04 }],
    [pickers.OklchColorPicker, { l: 0.9, c: 0.15455, h: 194.769 }, "p3"],
  ] as const)("keeps the hue at the right endpoint after moving the area in %s", async (component, initial, gamut?: string) => {
    const color = ref<unknown>(initial);
    const wrapper = mount(defineComponent({
      setup() {
        return () => h(component as Component, {
          modelValue: color.value,
          gamut,
          "onUpdate:modelValue": (value: unknown) => { color.value = value; },
        });
      },
    }));
    const area = wrapper.get(".vue-colorful__area");
    area.element.setPointerCapture = vi.fn();
    area.element.getBoundingClientRect = () => ({
      left: 0, top: 0, width: 100, height: 100,
      right: 100, bottom: 100, x: 0, y: 0, toJSON: () => ({}),
    });
    for (const type of ["pointerdown", "pointerup"]) {
      const event = new MouseEvent(type, { bubbles: true, clientX: 60, clientY: 40 });
      Object.defineProperty(event, "pointerId", { value: 1 });
      area.element.dispatchEvent(event);
    }
    await nextTick();

    const hue = wrapper.get<HTMLInputElement>(".vue-colorful__hue");
    hue.element.value = "300";
    await hue.trigger("input");
    hue.element.value = "360";
    await hue.trigger("input");
    expect(hue.element.value).toBe("360");
    await hue.trigger("change");
    expect(hue.element.value).toBe("360");

    color.value = initial;
    await nextTick();
    expect(Number(hue.element.value)).toBeGreaterThan(90);
    expect(Number(hue.element.value)).toBeLessThan(270);

    hue.element.value = "0";
    await hue.trigger("input");
    expect(hue.element.value).toBe("0");
    wrapper.unmount();
  });

  it("rejects malformed HEX input", () => {
    expect(() => mount(pickers.HexColorPicker, { props: { modelValue: "#invalid" } })).toThrow("Invalid HEX color");
  });

  it("selects colors outside sRGB when the OKLCH picker uses P3", async () => {
    const wrapper = mount(pickers.OklchColorPicker, {
      props: { modelValue: { l: 0.64857, c: 0.29949, h: 28.958 }, gamut: "p3" },
    });
    await wrapper.find("input").setValue("120");
    const result = wrapper.emitted("update:modelValue")?.[0][0] as pickers.OklchColor;
    const p3 = toRgba({ type: "oklch", ...result }, "display-p3");
    const srgb = toRgba({ type: "oklch", ...result }, "srgb");
    expect(p3.g).toBeGreaterThan(0.99);
    expect(srgb.g).toBeGreaterThan(1);
  });

  it.each([
    [pickers.OklchColorPicker, { l: 0.62796, c: 0.25768, h: 29.234 }],
    [pickers.OklchaColorPicker, { l: 0.62796, c: 0.25768, h: 29.234, a: 0.5 }],
    [pickers.OklchStringColorPicker, "oklch(0.62796 0.25768 29.234)"],
    [pickers.OklchaStringColorPicker, "oklch(0.62796 0.25768 29.234 / 0.5)"],
    [pickers.OklabColorPicker, { l: 0.62796, a: 0.22486, b: 0.12585 }],
    [pickers.OklabaColorPicker, { l: 0.62796, a: 0.22486, b: 0.12585, alpha: 0.5 }],
    [pickers.OklabStringColorPicker, "oklab(0.62796 0.22486 0.12585)"],
    [pickers.OklabaStringColorPicker, "oklab(0.62796 0.22486 0.12585 / 0.5)"],
  ] as const)("emits a compatible OK color from %s", async (component, input) => {
    const wrapper = mount(component as Component, { props: { modelValue: input } });
    await wrapper.find("input").setValue("120");
    const result = wrapper.emitted("update:modelValue")?.[0]?.[0];
    expect(typeof result).toBe(typeof input);
    expect(wrapper.emitted("changeEnd")).toHaveLength(1);
  });
});
