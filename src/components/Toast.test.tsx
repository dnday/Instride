// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("framer-motion", async () => {
  const actual = await vi.importActual<typeof import("framer-motion")>("framer-motion");
  return {
    ...actual,
    AnimatePresence: ({ children }: { children: ReactNode }) => <>{children}</>,
  };
});

import { MotionProvider } from "@/components/Motion";
import { clearToasts, toast, Toaster } from "@/components/Toast";

function renderToaster() {
  return render(
    <MotionProvider>
      <Toaster />
    </MotionProvider>,
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  clearToasts();
});

afterEach(() => {
  clearToasts();
  vi.useRealTimers();
});

describe("Toast", () => {
  it("toast sukses memakai role=status, aria-live=polite, dan auto-dismiss", () => {
    renderToaster();
    act(() => {
      toast.success("Catatan tersimpan.");
    });

    const el = screen.getByRole("status");
    expect(el).toHaveAttribute("aria-live", "polite");
    expect(el).toHaveTextContent("Catatan tersimpan.");

    act(() => {
      vi.advanceTimersByTime(4600);
    });
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("toast error memakai role=alert, aria-live=assertive, dan tidak auto-dismiss", () => {
    renderToaster();
    act(() => {
      toast.error("Gagal menyimpan. Periksa koneksi lalu coba lagi.");
    });

    const el = screen.getByRole("alert");
    expect(el).toHaveAttribute("aria-live", "assertive");
    expect(el).toHaveTextContent("Gagal menyimpan. Periksa koneksi lalu coba lagi.");

    act(() => {
      vi.advanceTimersByTime(30000);
    });
    expect(screen.getByRole("alert")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Tutup notifikasi" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
