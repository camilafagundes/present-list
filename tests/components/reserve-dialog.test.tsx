import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ReserveDialog } from "@/components/public/reserve-dialog";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/lib/reservations/actions", () => ({
  reserveGiftAction: vi.fn(),
  markRedirectedAction: vi.fn(),
}));

vi.mock("@/lib/reservations/storage", () => ({
  saveReservationToken: vi.fn(),
}));

import { reserveGiftAction } from "@/lib/reservations/actions";

const GIFT_ID = "123e4567-e89b-12d3-a456-426614174001";
const TOKEN = "123e4567-e89b-12d3-a456-426614174000";

describe("ReserveDialog", () => {
  beforeEach(() => {
    vi.mocked(reserveGiftAction).mockReset();
  });

  it("abre modal e valida nome longo no cliente", async () => {
    render(
      <ReserveDialog
        giftId={GIFT_ID}
        giftSlug="cafeteira"
        giftTitle="Cafeteira"
        privacyNotice="Aviso de privacidade."
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /escolher presente/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/aviso de privacidade/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/seu nome/i), {
      target: { value: "a".repeat(121) },
    });
    fireEvent.click(screen.getByRole("button", { name: /confirmar escolha/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
    expect(reserveGiftAction).not.toHaveBeenCalled();
  });

  it("reserva valida exibe sucesso e link externo com noreferrer", async () => {
    vi.mocked(reserveGiftAction).mockResolvedValue({
      ok: true,
      token: TOKEN,
      expiresAt: "2099-06-01T12:00:00.000Z",
      purchaseUrl: "https://loja.example/p",
    });

    render(
      <ReserveDialog
        giftId={GIFT_ID}
        giftSlug="cafeteira"
        giftTitle="Cafeteira"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /escolher presente/i }));
    fireEvent.click(screen.getByRole("button", { name: /confirmar escolha/i }));

    await waitFor(() => {
      expect(screen.getByText(/presente reservado/i)).toBeInTheDocument();
    });

    const storeLink = screen.getByRole("link", { name: /acessar a loja/i });
    expect(storeLink).toHaveAttribute("href", "https://loja.example/p");
    expect(storeLink).toHaveAttribute("rel", "noreferrer");
    expect(storeLink).toHaveAttribute("target", "_blank");
  });

  it("trata conflito de reserva", async () => {
    vi.mocked(reserveGiftAction).mockResolvedValue({
      ok: false,
      code: "conflict",
      message: "Este presente acabou de ser reservado por outra pessoa.",
    });

    render(
      <ReserveDialog
        giftId={GIFT_ID}
        giftSlug="cafeteira"
        giftTitle="Cafeteira"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /escolher presente/i }));
    fireEvent.click(screen.getByRole("button", { name: /confirmar escolha/i }));

    await waitFor(() => {
      expect(screen.getByText(/presente indisponível/i)).toBeInTheDocument();
    });
  });
});
