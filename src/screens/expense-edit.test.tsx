import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Alert, type AlertButton } from "react-native";
import EditExpense from "../../app/(app)/expense/[id]";
import { budgetSummary } from "../api/budgets";
import type { ExpenseResponse } from "../api/types";

/**
 * The Edit expense route (TEN-543): saving or deleting changes what the month's budgets have
 * spent, so Home's meter and the Budgets screen must refetch their summary, not wait for a pull.
 * Lives under `src/` because jest only matches there and expo-router treats `app/` as routes (R15).
 */

const coffee: ExpenseResponse = {
  id: 5,
  amount: 9_000,
  amountInBaseCurrency: 9_000,
  currency: "PHP",
  category: "Food",
  description: "Coffee",
  date: "2026-11-17T08:00:00+08:00",
};

jest.mock("../api/expenses", () => ({
  getExpense: jest.fn(async () => coffee),
  updateExpense: jest.fn(async () => coffee),
  deleteExpense: jest.fn(async () => undefined),
  listExpenses: jest.fn(async () => [coffee]),
  listCategories: jest.fn(async () => [{ id: 1, name: "Food" }]),
}));
jest.mock("../api/budgets", () => ({
  budgetSummary: jest.fn(async (month: string) => ({ month, items: [] })),
}));

const mockNavigate = jest.fn();
jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual<typeof import("react")>("react");
  return {
    Stack: { Screen: () => null },
    useRouter: () => ({ navigate: mockNavigate, back: jest.fn() }),
    useLocalSearchParams: () => ({ id: "5" }),
    useFocusEffect: (effect: () => void | (() => void)) => {
      useEffect(() => effect(), [effect]);
    },
  };
});

/** Stands in for Home's meter: an observer of the month's summary, as a mounted tab keeps. */
function SummaryObserver() {
  useQuery({ queryKey: ["budgets", "summary", "2026-11"], queryFn: () => budgetSummary("2026-11") });
  return null;
}

async function renderEdit() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  render(
    <QueryClientProvider client={client}>
      <SummaryObserver />
      <EditExpense />
    </QueryClientProvider>,
  );
  await screen.findByText("Save changes");
  await waitFor(() => expect(budgetSummary).toHaveBeenCalledTimes(1));
}

beforeEach(() => {
  mockNavigate.mockClear();
  jest.mocked(budgetSummary).mockClear();
});

describe("Edit expense refreshes the budget summary", () => {
  it("after saving a change", async () => {
    await renderEdit();
    fireEvent.press(screen.getByText("Save changes"));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
    await waitFor(() => expect(budgetSummary).toHaveBeenCalledTimes(2));
  });

  it("after deleting the expense", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    await renderEdit();
    fireEvent.press(screen.getByText("Delete expense"));
    const buttons = alert.mock.calls[0][2] as AlertButton[];
    buttons.find((b) => b.style === "destructive")?.onPress?.();
    await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
    await waitFor(() => expect(budgetSummary).toHaveBeenCalledTimes(2));
    alert.mockRestore();
  });
});
