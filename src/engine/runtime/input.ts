const IGNORED_TARGETS = "button, a, input, select, textarea, [contenteditable]";

/**
 * Wires the single game button: Space on the keyboard, a click or a touch on
 * `surface`. Returns a function that removes the listeners.
 */
export function bindOneButton(surface: HTMLElement, onPress: () => void): () => void {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.code !== "Space" && event.key !== " ") return;
    // Let Space activate focused controls (such as the mute button) normally.
    if (event.target instanceof Element && event.target.closest(IGNORED_TARGETS)) return;
    event.preventDefault();
    if (event.repeat) return;
    onPress();
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.target instanceof Element && event.target.closest(IGNORED_TARGETS)) return;
    event.preventDefault();
    onPress();
  };

  // Prevents the long-press menu and double-tap zoom on touch screens.
  const prevent = (event: Event) => event.preventDefault();

  window.addEventListener("keydown", onKeyDown);
  surface.addEventListener("pointerdown", onPointerDown);
  surface.addEventListener("contextmenu", prevent);
  surface.addEventListener("dblclick", prevent);

  return () => {
    window.removeEventListener("keydown", onKeyDown);
    surface.removeEventListener("pointerdown", onPointerDown);
    surface.removeEventListener("contextmenu", prevent);
    surface.removeEventListener("dblclick", prevent);
  };
}
