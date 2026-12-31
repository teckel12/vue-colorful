import { readFileSync } from "node:fs";
import { mount } from "@vue/test-utils";
import { expect, it } from "vitest";
import { PickerControls } from "../src/PickerControls";

it("reveals only the focused slider label when labels are hidden", () => {
  const style = document.createElement("style");
  style.textContent = readFileSync("src/style.css", "utf8");
  document.head.append(style);
  const wrapper = mount(PickerControls, {
    props: { color: { h: 120, s: 50, v: 60, a: 0.5 }, alpha: true },
    attachTo: document.body,
  });
  try {
    const inputs = wrapper.findAll("input");
    const labels = wrapper.findAll("label span");
    const displays = () => {
      // Refresh jsdom's computed styles after focus changes.
      style.textContent = style.textContent;
      return labels.map(label => getComputedStyle(label.element).display);
    };
    expect(displays()).toEqual(["none", "none", "none", "none"]);
    inputs.forEach((input, index) => {
      input.element.focus();
      expect(displays()).toEqual(labels.map((_, labelIndex) => labelIndex === index ? "block" : "none"));
    });
    inputs[3].element.blur();
    expect(displays()).toEqual(["none", "none", "none", "none"]);
  } finally {
    wrapper.unmount();
    style.remove();
  }
});

it("shows slider values only when their labels are visible", async () => {
  const style = document.createElement("style");
  style.textContent = readFileSync("src/style.css", "utf8");
  document.head.append(style);
  const wrapper = mount(PickerControls, {
    props: { color: { h: 120, s: 50, v: 60, a: 0.5 }, alpha: true },
    attachTo: document.body,
  });
  try {
    const inputs = wrapper.findAll("input");
    const labels = wrapper.findAll("label span");
    const values = wrapper.findAll("label output");
    const readDisplays = () => {
      style.textContent = style.textContent;
      return {
        labels: labels.map(label => getComputedStyle(label.element).display),
        values: values.map(value => getComputedStyle(value.element).display),
      };
    };
    expect(readDisplays()).toEqual({
      labels: ["none", "none", "none", "none"],
      values: ["none", "none", "none", "none"],
    });

    inputs[0].element.focus();
    const focusedDisplays = readDisplays();
    expect(focusedDisplays.labels).toEqual(["block", "none", "none", "none"]);
    expect(focusedDisplays.values).toEqual(["block", "none", "none", "none"]);

    await wrapper.setProps({ showLabels: true });
    const shownDisplays = readDisplays();
    expect(shownDisplays.labels).not.toContain("none");
    expect(shownDisplays.values).not.toContain("none");
  } finally {
    wrapper.unmount();
    style.remove();
  }
});
