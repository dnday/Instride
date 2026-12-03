// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import DailyEntryForm from "./DailyEntryForm";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, push: vi.fn() }) }));

const rpc = vi.fn();
const invoke = vi.fn();
const getUser = vi.fn();
vi.mock("@/lib/supabaseClient", () => ({
  getSupabaseClient: () => ({ auth: { getUser }, rpc, functions: { invoke } }),
  SupabaseConfigError: class extends Error {},
}));

const submit = () =>
  fireEvent.submit(screen.getByRole("button", { name: /simpan catatan/i }).closest("form")!);
const pickMood = (v: number) => fireEvent.click(screen.getByRole("radio", { name: new RegExp(`mood ${v}`, "i") }));
const typeJournal = (text: string) =>
  fireEvent.change(screen.getByLabelText(/jurnal/i), { target: { value: text } });

beforeEach(() => {
  replace.mockReset();
  rpc.mockReset().mockResolvedValue({ data: { mood_id: 1, journal_id: 1 }, error: null });
  invoke.mockReset().mockResolvedValue({ data: { reflection: null } });
  getUser.mockReset().mockResolvedValue({ data: { user: { id: "u1" } } });
});

describe("DailyEntryForm", () => {
  it("menampilkan pilihan mood 1-5 dan textarea jurnal opsional", () => {
    render(<DailyEntryForm alreadyToday={false} />);
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    expect(screen.getByLabelText(/jurnal/i)).toBeInTheDocument();
    expect(screen.getByText("0/5000")).toBeInTheDocument();
  });

  it("menolak tanpa mood dan tidak memanggil Supabase", async () => {
    render(<DailyEntryForm alreadyToday={false} />);
    typeJournal("isi jurnal");
    submit();
    expect(await screen.findByText("Mood wajib diisi")).toBeInTheDocument();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("menampilkan error mood dan jurnal sekaligus", async () => {
    render(<DailyEntryForm alreadyToday={false} />);
    typeJournal("a".repeat(5001));
    submit();
    expect(await screen.findByText("Mood wajib diisi")).toBeInTheDocument();
    expect(screen.getByText("Jurnal maksimal 5000 karakter")).toBeInTheDocument();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("menyimpan mood + jurnal lewat satu RPC lalu mengosongkan form", async () => {
    const onSaved = vi.fn();
    render(<DailyEntryForm alreadyToday={false} onSaved={onSaved} />);
    pickMood(4);
    typeJournal("hari ini baik");
    submit();
    await waitFor(() =>
      expect(rpc).toHaveBeenCalledWith("save_daily_entry", { p_mood: 4, p_content: "hari ini baik", p_activities: [] }),
    );
    expect(await screen.findByText("Catatan harian tersimpan.")).toBeInTheDocument();
    expect(screen.getByText("Baik")).toBeInTheDocument(); // ringkasan mood yang baru disimpan
    expect(onSaved).toHaveBeenCalled();
    // Layar sukses menggantikan form; "Tulis catatan lagi" mengembalikan form yang sudah kosong
    fireEvent.click(screen.getByRole("button", { name: /tulis catatan lagi/i }));
    expect(screen.getByLabelText(/jurnal/i)).toHaveValue("");
    expect(screen.getByRole("radio", { name: /mood 4/i })).toHaveAttribute("aria-checked", "false");
  });

  it("menampilkan rujukan krisis hanya bila jurnal berisi ungkapan menyakiti diri", async () => {
    const { unmount } = render(<DailyEntryForm alreadyToday={false} />);
    pickMood(2);
    typeJournal("capek sama tugas");
    submit();
    expect(await screen.findByText("Catatan harian tersimpan.")).toBeInTheDocument();
    expect(screen.queryByText(/tidak harus menghadapinya sendirian/i)).toBeNull();
    unmount();

    render(<DailyEntryForm alreadyToday={false} />);
    pickMood(1);
    typeJournal("rasanya pengen mati aja");
    submit();
    expect(await screen.findByText(/tidak harus menghadapinya sendirian/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /119 ext\. 8/ })).toHaveAttribute("href", "tel:119");
  });

  it("tag aktivitas yang dipilih ikut dikirim, klik kedua membatalkan", async () => {
    render(<DailyEntryForm alreadyToday={false} />);
    pickMood(4);
    fireEvent.click(screen.getByRole("button", { name: /tidur cukup/i }));
    fireEvent.click(screen.getByRole("button", { name: /olahraga/i }));
    fireEvent.click(screen.getByRole("button", { name: /olahraga/i }));
    expect(screen.getByRole("button", { name: /tidur cukup/i })).toHaveAttribute("aria-pressed", "true");
    submit();
    await waitFor(() =>
      expect(rpc).toHaveBeenCalledWith("save_daily_entry", { p_mood: 4, p_content: null, p_activities: ["tidur"] }),
    );
  });

  it("mood 1-2 mengarahkan ke Bantuan dan Chat Konselor, mood baik tidak", async () => {
    const { unmount } = render(<DailyEntryForm alreadyToday={false} />);
    pickMood(2);
    submit();
    expect(await screen.findByText("Hari ini sedang berat, ya?")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /latihan napas/i })).toHaveAttribute("href", "/bantuan");
    expect(screen.getByRole("link", { name: /ngobrol dengan konselor/i })).toHaveAttribute("href", "/chat");
    unmount();

    render(<DailyEntryForm alreadyToday={false} />);
    pickMood(4);
    submit();
    expect(await screen.findByText("Catatan harian tersimpan.")).toBeInTheDocument();
    expect(screen.queryByText("Hari ini sedang berat, ya?")).toBeNull();
  });

  it("menampilkan refleksi AI untuk jurnal biasa, tidak meminta refleksi untuk jurnal berisi ungkapan krisis", async () => {
    invoke.mockResolvedValue({ data: { reflection: "Kedengarannya tugas itu berat. Apa yang paling membantu tadi?" } });
    const { unmount } = render(<DailyEntryForm alreadyToday={false} />);
    pickMood(3);
    typeJournal("tugas numpuk banget");
    submit();
    expect(await screen.findByText(/apa yang paling membantu tadi/i)).toBeInTheDocument();
    expect(invoke).toHaveBeenCalledWith("reflect", { body: { journal_id: 1 } });
    unmount();

    invoke.mockClear();
    render(<DailyEntryForm alreadyToday={false} />);
    pickMood(1);
    typeJournal("rasanya pengen mati aja");
    submit();
    expect(await screen.findByText("Catatan harian tersimpan.")).toBeInTheDocument();
    expect(invoke).not.toHaveBeenCalled();
  });

  it("jurnal kosong/spasi dikirim sebagai null (hanya mood)", async () => {
    render(<DailyEntryForm alreadyToday={false} />);
    pickMood(3);
    typeJournal("   ");
    submit();
    await waitFor(() => expect(rpc).toHaveBeenCalledWith("save_daily_entry", { p_mood: 3, p_content: null, p_activities: [] }));
  });

  it("error penyimpanan ditampilkan dalam bahasa Indonesia dan isian dipertahankan", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "42501", message: "permission denied" } });
    render(<DailyEntryForm alreadyToday={false} />);
    pickMood(2);
    typeJournal("tetap ada");
    submit();
    expect(await screen.findByText(/tidak memiliki izin/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/jurnal/i)).toHaveValue("tetap ada");
  });

  it("sesi berakhir saat menyimpan -> diarahkan ke /login", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "PGRST301", message: "JWT expired" } });
    render(<DailyEntryForm alreadyToday={false} />);
    pickMood(5);
    submit();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
  });

  it("tanpa sesi -> diarahkan ke /login tanpa memanggil RPC", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    render(<DailyEntryForm alreadyToday={false} />);
    pickMood(5);
    submit();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
    expect(rpc).not.toHaveBeenCalled();
  });

  it("memberi tahu bila sudah mencatat hari ini, tapi tetap bisa menambah", () => {
    render(<DailyEntryForm alreadyToday />);
    expect(screen.getByText(/sudah mencatat hari ini/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /simpan catatan/i })).toBeEnabled();
  });
});
