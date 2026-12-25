import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { PickerControls } from "../src/PickerControls";

describe("PickerControls", () => {
  const color = { h: 120, s: 50, v: 60, a: 0.5 };

  it("exposes named keyboard-operable controls and opacity only when enabled", async () => {
    const wrapper = mount(PickerControls, { props: { color, alpha: true } });
    const inputs = wrapper.findAll("input");
    expect(inputs).toHaveLength(4);
    expect(wrapper.findAll("label").map((label) => label.text())).toEqual([
      "Hue", "Saturation", "Brightness", "Opacity",
    ]);
    await inputs[0].setValue("180");
    expect(wrapper.emitted("change")?.[0]).toEqual([{ ...color, h: 180 }]);
    expect(wrapper.emitted("changeEnd")?.[0]).toEqual([{ ...color, h: 180 }]);
    await wrapper.setProps({ alpha: false });
    expect(wrapper.findAll("input")).toHaveLength(3);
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
});
