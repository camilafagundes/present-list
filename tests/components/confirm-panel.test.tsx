import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { ConfirmPanel } from "@/components/public/confirm-panel";

vi.mock("@/lib/reservations/actions", () => ({
  confirmReservationAction: vi.fn(),
  cancelReservationAction: vi.fn(),
}));

import {
  confirmReservationAction,
  cancelReservationAction,
} from "@/lib/reservations/actions";

const TOKEN = "123e4567-e89b-12d3-a456-426614174000";

describe("ConfirmPanel", () => {
  beforeEach(() => {
    vi.mocked(confirmReservationAction).mockReset();
    vi.mocked(cancelReservationAction).mockReset();
  });

  it("renderiza botoes de confirmar, adiar e cancelar reserva", () => {
    render(<ConfirmPanel token={TOKEN} giftTitle="Cafeteira" expiresAt="2099-01-01T12:00:00Z" />);
    expect(
      screen.getByRole("button", { name: /já comprei este presente/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /ainda não comprei/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /cancelar minha reserva/i }),
    ).toBeInTheDocument();
  });

  it("confirma compra com sucesso e impede nova execucao", async () => {
    vi.mocked(confirmReservationAction).mockResolvedValue({ ok: true });
    render(<ConfirmPanel token={TOKEN} giftTitle="Cafeteira" expiresAt="2099-01-01T12:00:00Z" />);

    fireEvent.click(screen.getByRole("button", { name: /já comprei este presente/i }));

    await waitFor(() => {
      expect(screen.getByText(/compra confirmada/i)).toBeInTheDocument();
    });
    expect(confirmReservationAction).toHaveBeenCalledOnce();
    expect(
      screen.queryByRole("button", { name: /já comprei este presente/i }),
    ).not.toBeInTheDocument();
  });

  it("exige confirmacao antes de cancelar", async () => {
    vi.mocked(cancelReservationAction).mockResolvedValue({ ok: true });
    render(<ConfirmPanel token={TOKEN} giftTitle="Cafeteira" expiresAt="2099-01-01T12:00:00Z" />);

    fireEvent.click(screen.getByRole("button", { name: /cancelar minha reserva/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /sim, cancelar reserva/i }));

    await waitFor(() => {
      expect(screen.getByText(/reserva cancelada/i)).toBeInTheDocument();
    });
    expect(cancelReservationAction).toHaveBeenCalledOnce();
  });
});
