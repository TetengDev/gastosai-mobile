import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState, type RefObject } from "react";

/**
 * Whether this screen is the one on screen. Tabs and hidden routes stay mounted when the user
 * leaves them, so anything that should play or land only while seen is gated on this: a cheer
 * played behind another tab is spent where nobody sees it.
 *
 * `focused` is state, for rendering. `focusedRef` is the same answer for code that reads it after
 * an await, where a rendered value would be stale. `onBlur` runs as the screen is left; pass a
 * stable function, since a new one each render would re-run the focus effect.
 */
export function useFocusGate(onBlur?: () => void): {
  focused: boolean;
  focusedRef: RefObject<boolean>;
} {
  const [focused, setFocused] = useState(false);
  const focusedRef = useRef(false);
  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      setFocused(true);
      return () => {
        focusedRef.current = false;
        setFocused(false);
        onBlur?.();
      };
    }, [onBlur]),
  );
  return { focused, focusedRef };
}
