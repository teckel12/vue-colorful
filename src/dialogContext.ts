import type { Component, InjectionKey } from "vue";

export interface DialogContext {
  registerValueField: (field: Component) => () => void;
}

export const dialogContextKey: InjectionKey<DialogContext> = Symbol("ColorPickerDialog");
