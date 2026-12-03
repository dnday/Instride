-- Tag aktivitas pada catatan mood (fitur "apa yang memengaruhi mood-mu").
-- Hanya bisa dibaca pemiliknya (RLS moods yang sudah ada); tidak ikut statistik kampus.

ALTER TABLE public.moods ADD COLUMN IF NOT EXISTS activities TEXT[] NOT NULL DEFAULT '{}';

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'moods_activities_check') THEN
        ALTER TABLE public.moods ADD CONSTRAINT moods_activities_check CHECK (
            activities <@ ARRAY['tidur','olahraga','kuliah','tugas','teman','keluarga','istirahat','begadang']::TEXT[]
        );
    END IF;
END $$;

-- Ganti fungsi 2 argumen dengan versi 3 argumen (argumen baru opsional), supaya PostgREST tidak bingung memilih
DROP FUNCTION IF EXISTS public.save_daily_entry(INT, TEXT);

CREATE OR REPLACE FUNCTION public.save_daily_entry(p_mood INT, p_content TEXT DEFAULT NULL, p_activities TEXT[] DEFAULT '{}')
RETURNS JSONB
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_mood_id INT;
    v_journal_id INT;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Sesi tidak valid' USING ERRCODE = '28000';
    END IF;

    -- Pesan dan kode error dibaca oleh mapSaveError di frontend
    IF p_mood IS NULL OR p_mood NOT BETWEEN 1 AND 5 THEN
        RAISE EXCEPTION 'Mood harus bernilai antara 1 sampai 5' USING ERRCODE = '22023';
    END IF;
    IF p_content IS NOT NULL AND char_length(p_content) > 5000 THEN
        RAISE EXCEPTION 'journals_content_check: Jurnal maksimal 5000 karakter' USING ERRCODE = '23514';
    END IF;

    INSERT INTO public.moods (user_id, mood_value, activities)
    VALUES (v_uid, p_mood, COALESCE(p_activities, '{}'))
    RETURNING mood_id INTO v_mood_id;

    IF p_content IS NOT NULL AND btrim(p_content) <> '' THEN
        INSERT INTO public.journals (user_id, content)
        VALUES (v_uid, p_content)
        RETURNING journal_id INTO v_journal_id;
    END IF;

    RETURN jsonb_build_object('mood_id', v_mood_id, 'journal_id', v_journal_id);
END;
$$;

REVOKE ALL ON FUNCTION public.save_daily_entry(INT, TEXT, TEXT[]) FROM PUBLIC;
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        REVOKE ALL ON FUNCTION public.save_daily_entry(INT, TEXT, TEXT[]) FROM anon;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        GRANT EXECUTE ON FUNCTION public.save_daily_entry(INT, TEXT, TEXT[]) TO authenticated;
    END IF;
END $$;
