-- Chat konselor (#59)
-- Prinsip (PRIVASI_DAN_DASAR_KLINIS.md):
-- 1. Hanya mahasiswa yang memulai percakapan. Konselor tidak bisa menghubungi mahasiswa lebih dulu,
--    jadi data agregat k-anonymity tidak bisa dipakai untuk menyasar individu.
-- 2. Persetujuan eksplisit dicatat (consent_at) karena isi pesan adalah data kesehatan (UU 27/2022).
-- 3. Konselor hanya melihat nama yang dipilih mahasiswa (display_name), tidak bisa membaca users/jurnal.
-- 4. Semua pesan terhapus ikut akun (ON DELETE CASCADE).

CREATE TABLE public.conversations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.users(user_id) ON DELETE CASCADE,
    display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 1 AND 60),
    consent_at timestamptz NOT NULL,
    status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.messages (
    id bigserial PRIMARY KEY,
    conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    sender_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.users(user_id) ON DELETE CASCADE,
    body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX messages_conversation_idx ON public.messages (conversation_id, created_at);

ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Peserta percakapan: pemiliknya (mahasiswa) atau konselor/admin
CREATE OR REPLACE FUNCTION public.can_access_conversation(cid uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
    SELECT EXISTS (SELECT 1 FROM public.conversations c WHERE c.id = cid AND c.student_id = auth.uid())
        OR public.is_konselor();
$$;

CREATE POLICY "Peserta membaca percakapan" ON public.conversations
    FOR SELECT USING (student_id = auth.uid() OR public.is_konselor());
CREATE POLICY "Mahasiswa memulai percakapan" ON public.conversations
    FOR INSERT WITH CHECK (student_id = auth.uid() AND NOT public.is_konselor() AND consent_at IS NOT NULL);
CREATE POLICY "Peserta menutup percakapan" ON public.conversations
    FOR UPDATE USING (student_id = auth.uid() OR public.is_konselor());

CREATE POLICY "Peserta membaca pesan" ON public.messages
    FOR SELECT USING (public.can_access_conversation(conversation_id));
CREATE POLICY "Peserta mengirim pesan ke percakapan terbuka" ON public.messages
    FOR INSERT WITH CHECK (
        sender_id = auth.uid()
        AND public.can_access_conversation(conversation_id)
        AND EXISTS (SELECT 1 FROM public.conversations c WHERE c.id = conversation_id AND c.status = 'open')
    );

-- Hanya status yang boleh diubah, pesan tidak bisa diedit atau dihapus pengguna
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        REVOKE UPDATE, DELETE ON public.conversations FROM authenticated;
        REVOKE UPDATE, DELETE ON public.messages FROM authenticated;
        GRANT SELECT, INSERT ON public.conversations, public.messages TO authenticated;
        GRANT UPDATE (status) ON public.conversations TO authenticated;
        GRANT USAGE ON SEQUENCE public.messages_id_seq TO authenticated;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        REVOKE ALL ON public.conversations, public.messages FROM anon;
    END IF;
    -- Realtime menghormati RLS, jadi pesan hanya tersiar ke peserta
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.messages, public.conversations;
    END IF;
END $$;
