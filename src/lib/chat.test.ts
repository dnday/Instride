import { describe, expect, it } from "vitest";

import {
  buildInbox,
  type ChatMessage,
  cleanMessage,
  type Conversation,
  DISPLAY_NAME_MAX,
  MESSAGE_MAX,
  mergeMessages,
  preview,
  resolveDisplayName,
} from "./chat";

const msg = (id: number, created_at: string, conversation_id = "c1"): ChatMessage => ({
  id,
  conversation_id,
  sender_id: "u1",
  body: `pesan ${id}`,
  created_at,
});
const convo = (id: string, status: "open" | "closed", created_at: string): Conversation => ({
  id,
  student_id: "u1",
  display_name: "Mawar",
  consent_at: created_at,
  status,
  created_at,
});

describe("resolveDisplayName", () => {
  it("memakai nama profil atau nama samaran sesuai pilihan", () => {
    expect(resolveDisplayName("real", " Alice ", "Mawar")).toEqual({ name: "Alice" });
    expect(resolveDisplayName("alias", "Alice", " Mawar ")).toEqual({ name: "Mawar" });
  });
  it("menolak nama kosong dan terlalu panjang", () => {
    expect(resolveDisplayName("alias", "Alice", "   ")).toHaveProperty("error");
    expect(resolveDisplayName("real", "", "Mawar")).toHaveProperty("error");
    expect(resolveDisplayName("alias", "", "x".repeat(DISPLAY_NAME_MAX + 1))).toHaveProperty("error");
    expect(resolveDisplayName("alias", "", "x".repeat(DISPLAY_NAME_MAX))).toHaveProperty("name");
  });
});

describe("cleanMessage", () => {
  it("memangkas spasi dan menolak kosong atau melebihi batas", () => {
    expect(cleanMessage("  halo  ")).toBe("halo");
    expect(cleanMessage("   ")).toBeNull();
    expect(cleanMessage("x".repeat(MESSAGE_MAX))).not.toBeNull();
    expect(cleanMessage("x".repeat(MESSAGE_MAX + 1))).toBeNull();
  });
});

describe("batas karakter chat mengikuti char_length database", () => {
  it("2000 emoji (4000 unit UTF-16) diterima, 2001 ditolak", () => {
    expect(cleanMessage("😀".repeat(MESSAGE_MAX))).not.toBeNull();
    expect(cleanMessage("😀".repeat(MESSAGE_MAX + 1))).toBeNull();
  });
  it("membuang karakter NUL; pesan yang hanya NUL dianggap kosong", () => {
    expect(cleanMessage("ha\u0000lo")).toBe("halo");
    expect(cleanMessage("\u0000")).toBeNull();
  });
  it("nama samaran 60 emoji diterima", () => {
    expect(resolveDisplayName("alias", "", "😀".repeat(DISPLAY_NAME_MAX))).toHaveProperty("name");
  });
});

describe("mergeMessages", () => {
  it("membuang duplikat dan mengurutkan menurut waktu", () => {
    const merged = mergeMessages([msg(2, "2026-12-01T10:01:00Z")], [msg(2, "2026-12-01T10:01:00Z"), msg(1, "2026-12-01T10:00:00Z")]);
    expect(merged.map((m) => m.id)).toEqual([1, 2]);
  });
  it("memakai id sebagai pemecah waktu yang sama", () => {
    const merged = mergeMessages([msg(5, "2026-12-01T10:00:00Z")], [msg(4, "2026-12-01T10:00:00Z")]);
    expect(merged.map((m) => m.id)).toEqual([4, 5]);
  });
});

describe("preview", () => {
  it("meratakan spasi dan memotong teks panjang", () => {
    expect(preview("a\n\n b")).toBe("a b");
    expect(preview("x".repeat(100), 10)).toHaveLength(10);
  });
});

describe("buildInbox", () => {
  it("menaruh percakapan terbuka dulu, lalu yang terbaru aktif", () => {
    const convos = [
      convo("lama-tutup", "closed", "2026-11-01T00:00:00Z"),
      convo("sepi", "open", "2026-11-10T00:00:00Z"),
      convo("ramai", "open", "2026-11-05T00:00:00Z"),
    ];
    const inbox = buildInbox(convos, [msg(1, "2026-12-01T09:00:00Z", "ramai"), msg(2, "2026-11-20T09:00:00Z", "lama-tutup")]);
    expect(inbox.map((i) => i.conversation.id)).toEqual(["ramai", "sepi", "lama-tutup"]);
    expect(inbox[0].last?.id).toBe(1);
    expect(inbox[1].last).toBeNull();
  });
});
