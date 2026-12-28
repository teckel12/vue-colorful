import { mount } from "@vue/test-utils";
import axe from "axe-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";
import { ColorPickerDialog, HexColorInput, HexColorPicker } from "../src";

describe("accessibility", () => {
  afterEach(() => { document.body.innerHTML = ""; });

  it.each([false, true])("has no automated WCAG violations with hideLabels=%s", async (hideLabels) => {
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.open = false;
    });
    const wrapper = mount(ColorPickerDialog, {
      props: { open: true },
      slots: {
        default: () => [
          h(HexColorPicker, { modelValue: "#aabbcc", hideLabels }),
          h(HexColorInput, { modelValue: "#aabbcc" }),
        ],
      },
      attachTo: document.body,
    });
    await nextTick();
    const results = await axe.run(document.body, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      rules: { "color-contrast": { enabled: false } },
    });
    expect(results.violations).toEqual([]);
    wrapper.unmount();
  });
});
