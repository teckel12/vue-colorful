import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";
import { ColorPickerDialog } from "../src/ColorPickerDialog";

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
    (dialog.querySelector("button") as HTMLButtonElement).click();
    await nextTick();
    await nextTick();
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(trigger.element);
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
});
