import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { HexColorPicker, formatColor } from "../src";

describe("public entry", () => {
  it("supports selecting a color and converting the emitted value", async () => {
    const wrapper = mount(HexColorPicker, { props: { modelValue: "#ff0000" } });
    await wrapper.get("input").setValue("120");
    const result = wrapper.emitted("update:modelValue")?.[0][0];
    expect(typeof result).toBe("string");
    expect(formatColor(result as string, "rgb")).toBe("rgb(0 255 0)");
  });
});
