import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { describe, expect, it, vi } from "vitest";
import { createSSRApp, h } from "vue";
import { PickerControls } from "../src/PickerControls";

describe("PickerControls", () => {
  const color = { h: 120, s: 50, v: 60, a: 0.5 };

  it("exposes named keyboard-operable controls and opacity only when enabled", async () => {
    const wrapper = mount(PickerControls, { props: { color, alpha: true } });
    const inputs = wrapper.findAll("input");
    expect(inputs).toHaveLength(4);
    expect(wrapper.findAll("label span").map((label) => label.text())).toEqual([
      "Hue", "Saturation", "Brightness", "Opacity",
    ]);
    expect(inputs.map((input) => input.classes().includes("vue-colorful__hue"))).toEqual([true, false, false, false]);
    expect(inputs.map((input) => input.classes().includes("vue-colorful__channel"))).toEqual([false, true, true, false]);
    expect(inputs.map((input) => input.classes().includes("vue-colorful__opacity"))).toEqual([false, false, false, true]);
    await inputs[0].setValue("180");
    expect(wrapper.emitted("change")?.[0]).toEqual([{ ...color, h: 180 }]);
    expect(wrapper.emitted("changeEnd")?.[0]).toEqual([{ ...color, h: 180 }]);
    await inputs[1].setValue("75");
    await inputs[2].setValue("25");
    expect(wrapper.emitted("change")?.slice(1)).toEqual([[{ ...color, s: 75 }], [{ ...color, v: 25 }]]);
    await inputs[3].setValue("0.75");
    expect(wrapper.emitted("change")?.[3]).toEqual([{ ...color, a: 0.75 }]);
    expect(wrapper.emitted("changeEnd")?.[3]).toEqual([{ ...color, a: 0.75 }]);
    await wrapper.setProps({ alpha: false });
    expect(wrapper.findAll("input")).toHaveLength(3);
  });

  it("shows hue in degrees and other slider values as percentages", async () => {
    const wrapper = mount(PickerControls, { props: { color, alpha: true } });
    const values = () => wrapper.findAll("output").map(output => output.text());
    expect(values()).toEqual(["120°", "50%", "60%", "50%"]);

    await wrapper.setProps({ color: { h: 359.6, s: 99.6, v: 0.4, a: 0.254 } });
    expect(values()).toEqual(["360°", "100%", "0%", "25%"]);

    await wrapper.setProps({ alpha: false });
    expect(values()).toEqual(["360°", "100%", "0%"]);
  });

  it("updates the opacity gradient and thumb color with the selected color and alpha", async () => {
    const wrapper = mount(PickerControls, { props: { color, alpha: true } });
    const opacity = wrapper.get<HTMLInputElement>(".vue-colorful__opacity");
    expect(opacity.element.style.color).toBe("rgba(77, 153, 77, 0.5)");
    expect(opacity.element.value).toBe("0.5");

    await wrapper.setProps({ color: { h: 0, s: 100, v: 100, a: 0 } });
    expect(opacity.element.style.color).toBe("rgba(255, 0, 0, 0)");
    expect(opacity.element.value).toBe("0");
  });

  it("updates channel gradients, thumb colors and positions with the selected color", async () => {
    const wrapper = mount(PickerControls, { props: { color, showSaturationBrightness: true } });
    const [, saturation, brightness] = wrapper.findAll<HTMLInputElement>("input");
    expect(saturation.element.style.backgroundImage).toBe("linear-gradient(to right, rgb(153, 153, 153), rgb(0, 153, 0))");
    expect(brightness.element.style.backgroundImage).toBe("linear-gradient(to right, rgb(0, 0, 0), rgb(128, 255, 128))");
    expect(saturation.element.style.color).toBe("rgb(77, 153, 77)");
    expect(brightness.element.style.color).toBe("rgb(77, 153, 77)");
    expect([saturation.element.value, brightness.element.value]).toEqual(["50", "60"]);

    await wrapper.setProps({ color: { h: 0, s: 100, v: 100, a: 1 } });
    expect(saturation.element.style.backgroundImage).toBe("linear-gradient(to right, rgb(255, 255, 255), rgb(255, 0, 0))");
    expect(brightness.element.style.backgroundImage).toBe("linear-gradient(to right, rgb(0, 0, 0), rgb(255, 0, 0))");
    expect(saturation.element.style.color).toBe("rgb(255, 0, 0)");
    expect(brightness.element.style.color).toBe("rgb(255, 0, 0)");
    expect([saturation.element.value, brightness.element.value]).toEqual(["100", "100"]);
  });

  it("renders Display P3 gradients with sRGB fallbacks during SSR", async () => {
    const html = await renderToString(createSSRApp({
      render: () => h(PickerControls, { color, alpha: true, gamut: "display-p3" }),
    }));
    expect(html).toContain("background-image:linear-gradient(to right, rgb(153 153 153), rgb(0 153 0))");
    expect(html).toContain("background-image:linear-gradient(to right, color(display-p3 0.6 0.6 0.6), color(display-p3 0 0.6 0))");
    expect(html).toContain("color:color(display-p3 0.3 0.6 0.3)");
    expect(html).toContain("linear-gradient(to right, rgb(76.5 153 76.5 / 0), rgb(76.5 153 76.5)),var(--vue-colorful-checkerboard)");
    expect(html).toContain("linear-gradient(to right, color(display-p3 0.3 0.6 0.3 / 0), color(display-p3 0.3 0.6 0.3)),var(--vue-colorful-checkerboard)");
    expect(html).toContain("color:color(display-p3 0.3 0.6 0.3 / 0.5)");
  });

  it("maps pointer movement into saturation and brightness", async () => {
    const wrapper = mount(PickerControls, { props: { color } });
    const area = wrapper.get(".vue-colorful__area");
    area.element.setPointerCapture = vi.fn();
    area.element.getBoundingClientRect = () => ({
      left: 10, top: 20, width: 100, height: 100,
      right: 110, bottom: 120, x: 10, y: 20, toJSON: () => ({}),
    });
    function pointer(type: string, x: number, y: number) {
      const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0 });
      Object.defineProperty(event, "pointerId", { value: 3 });
      area.element.dispatchEvent(event);
    }
    pointer("pointerdown", 35, 40);
    pointer("pointermove", 200, -20);
    pointer("pointerup", 200, -20);
    expect(wrapper.emitted("change")?.[0]).toEqual([{ ...color, s: 25, v: 80 }]);
    expect(wrapper.emitted("changeEnd")?.[0]).toEqual([{ ...color, s: 100, v: 100 }]);
  });

  it("ignores unrelated pointers and an area without dimensions", () => {
    const wrapper = mount(PickerControls, { props: { color } });
    const area = wrapper.get(".vue-colorful__area");
    area.element.setPointerCapture = vi.fn();
    const pointer = (type: string, id: number, button = 0) => {
      const event = new MouseEvent(type, { bubbles: true, button });
      Object.defineProperty(event, "pointerId", { value: id });
      area.element.dispatchEvent(event);
    };
    pointer("pointerdown", 1, 2);
    expect(area.element.setPointerCapture).not.toHaveBeenCalled();
    pointer("pointerdown", 1);
    pointer("pointerdown", 2);
    pointer("pointermove", 2);
    pointer("pointerup", 2);
    pointer("pointercancel", 1);
    expect(area.element.setPointerCapture).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted("change")).toBeUndefined();
    expect(wrapper.emitted("changeEnd")).toBeUndefined();
  });
});
