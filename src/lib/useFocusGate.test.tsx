import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";
import { useFocusGate } from "./useFocusGate";

// The stub runs the focus callback only while focused, and blurs and refocuses it the way
// expo-router does when the user leaves a mounted tab and comes back.
let mockSetFocus: (focused: boolean) => void = () => undefined;
jest.mock("expo-router", () => {
  const { useEffect, useState } = jest.requireActual<typeof import("react")>("react");
  return {
    useFocusEffect: (effect: () => void | (() => void)) => {
      const [focused, setFocused] = useState(false);
      mockSetFocus = setFocused;
      useEffect(() => (focused ? effect() : undefined), [effect, focused]);
    },
  };
});

const focus = (on: boolean) => act(() => mockSetFocus(on));

beforeEach(() => {
  mockSetFocus = () => undefined;
});

describe("useFocusGate", () => {
  it("is closed until the screen is focused", () => {
    const { result } = renderHook(() => useFocusGate());
    expect(result.current.focused).toBe(false);
    expect(result.current.focusedRef.current).toBe(false);
  });

  it("opens on focus and closes on blur, in state and in the ref", () => {
    const { result } = renderHook(() => useFocusGate());
    focus(true);
    expect(result.current.focused).toBe(true);
    expect(result.current.focusedRef.current).toBe(true);
    focus(false);
    expect(result.current.focused).toBe(false);
    expect(result.current.focusedRef.current).toBe(false);
  });

  it("runs onBlur as the screen is left, and only then", () => {
    const onBlur = jest.fn();
    renderHook(() => useFocusGate(onBlur));
    focus(true);
    expect(onBlur).not.toHaveBeenCalled();
    focus(false);
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});
