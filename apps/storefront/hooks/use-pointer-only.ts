import { useEffect, type RefObject } from "react";

/**
 * Keeps the repeated half of a looping row clickable with a mouse or finger but out of the Tab order.
 * Pair it with aria-hidden. (`inert` would also block clicks on products people can see.)
 */
export function usePointerOnly(ref: RefObject<HTMLElement | null>) {
  // No dependency list: the row's products can change on any render.
  useEffect(() => {
    ref.current?.querySelectorAll<HTMLElement>("a, button, input, select").forEach((element) => {
      element.tabIndex = -1;
    });
  });
}
