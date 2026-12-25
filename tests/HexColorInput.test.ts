import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { HexColorInput } from "../src/HexColorInput";

describe("HexColorInput", () => {
  it("keeps incomplete input visible and emits valid hex colors", async () => {
    const wrapper = mount(HexColorInput, { props: { modelValue: "#123456", prefixed: true } });
    expect((wrapper.element as HTMLInputElement).value).toBe("#123456");
    await wrapper.get("input").setValue("#ab");
    expect(wrapper.attributes("aria-invalid")).toBe("true");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    await wrapper.get("input").setValue("#abc");
    expect(wrapper.attributes("aria-invalid")).toBeUndefined();
    expect(wrapper.emitted("update:modelValue")).toEqual([["#abc"]]);
    await wrapper.setProps({ modelValue: "#abcdef" });
    expect((wrapper.element as HTMLInputElement).value).toBe("#abcdef");
  });

  it("supports alpha only when enabled", async () => {
    const wrapper = mount(HexColorInput, { props: { modelValue: "#fff" } });
    await wrapper.get("input").setValue("abcd");
    expect(wrapper.attributes("aria-invalid")).toBe("true");
    await wrapper.setProps({ alpha: true });
    await wrapper.get("input").setValue("abcd");
    expect(wrapper.emitted("update:modelValue")).toEqual([["#abcd"]]);
  });
});
