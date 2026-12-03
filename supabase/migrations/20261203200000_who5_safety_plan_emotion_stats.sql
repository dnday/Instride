-- 1) WHO-5 Well-Being Index (Topp dkk. 2015; versi Indonesia: Latifa dkk. 2023). 5 butir, tiap butir 0-5,
--    skor = jumlah x 4 (0-100). Hanya pemilik yang membaca jawabannya; kampus hanya agregat k = 10.
CREATE TABLE IF NOT EXISTS public.who5_responses (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES public.users(user_id) ON DELETE CASCADE,
    items SMALLINT[] NOT NULL CHECK (cardinality(items) = 5 AND 0 <= ALL (items) AND 5 >= ALL (items)),
    score SMALLINT GENERATED ALWAYS AS ((items[1] + items[2] + items[3] + items[4] + items[5]) * 4) STORED,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.who5_responses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Pemilik membaca WHO-5" ON public.who5_responses;
CREATE POLICY "Pemilik membaca WHO-5" ON public.who5_responses FOR SELECT USING (user_id = auth.uid());
DROP POLICY IF EXISTS "Pemilik mengisi WHO-5" ON public.who5_responses;
CREATE POLICY "Pemilik mengisi WHO-5" ON public.who5_responses
    FOR INSERT WITH CHECK (user_id = auth.uid() AND NOT public.is_konselor());

-- 2) Rencana keselamatan (Safety Planning Intervention, Stanley & Brown 2012): enam langkah, teks bebas milik sendiri.
CREATE TABLE IF NOT EXISTS public.safety_plans (
    user_id UUID PRIMARY KEY DEFAULT auth.uid() REFERENCES public.users(user_id) ON DELETE CASCADE,
    steps TEXT[] NOT NULL CHECK (cardinality(steps) = 6 AND char_length(array_to_string(steps, '')) <= 6000),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.safety_plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Pemilik mengelola rencana keselamatan" ON public.safety_plans;
CREATE POLICY "Pemilik mengelola rencana keselamatan" ON public.safety_plans
    FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        GRANT SELECT, INSERT ON public.who5_responses TO authenticated;
        GRANT USAGE ON SEQUENCE public.who5_responses_id_seq TO authenticated;
        GRANT SELECT, INSERT, UPDATE, DELETE ON public.safety_plans TO authenticated;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        REVOKE ALL ON public.who5_responses, public.safety_plans FROM anon;
    END IF;
END $$;

-- 3) Statistik kampus tambahan, hanya untuk konselor/admin, dengan k-anonymity k = 10 per minggu.
CREATE OR REPLACE FUNCTION public.campus_who5_stats()
RETURNS TABLE (period TIMESTAMPTZ, average_score NUMERIC, low_percentage NUMERIC, respondents BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
    -- Jawaban terakhir tiap mahasiswa per minggu; ambang rendah <= 50 (Topp dkk. 2015)
    WITH latest AS (
        SELECT DISTINCT ON (user_id, date_trunc('week', created_at))
               date_trunc('week', created_at) AS period, user_id, score
        FROM who5_responses
        ORDER BY user_id, date_trunc('week', created_at), created_at DESC
    )
    SELECT period, ROUND(AVG(score), 1), ROUND(COUNT(*) FILTER (WHERE score <= 50) * 100.0 / COUNT(*), 1), COUNT(*)
    FROM latest
    WHERE public.is_konselor()
    GROUP BY period
    HAVING COUNT(*) >= 10
    ORDER BY period;
$$;

CREATE OR REPLACE FUNCTION public.campus_emotion_stats()
RETURNS TABLE (period TIMESTAMPTZ, emotion TEXT, percentage NUMERIC, students BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
    WITH e AS (
        SELECT date_trunc('week', j.created_at) AS period, j.user_id, sa.emotion
        FROM sentiment_analysis sa JOIN journals j ON j.journal_id = sa.journal_id
        WHERE sa.emotion IS NOT NULL
    ),
    weeks AS (
        SELECT period, COUNT(*) AS total, COUNT(DISTINCT user_id) AS students FROM e GROUP BY period
    )
    SELECT e.period, e.emotion, ROUND(COUNT(*) * 100.0 / w.total, 1), w.students
    FROM e JOIN weeks w ON w.period = e.period
    WHERE public.is_konselor() AND w.students >= 10
    GROUP BY e.period, e.emotion, w.total, w.students
    ORDER BY e.period, 3 DESC;
$$;

REVOKE ALL ON FUNCTION public.campus_who5_stats(), public.campus_emotion_stats() FROM PUBLIC;
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        GRANT EXECUTE ON FUNCTION public.campus_who5_stats(), public.campus_emotion_stats() TO authenticated;
    END IF;
END $$;
