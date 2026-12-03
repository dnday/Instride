-- Label emosi jurnal (IndoBERT EmoT: sedih, marah, takut, senang, cinta), di samping sentimen.
-- Ditulis hanya oleh Edge Function (service role), dibaca pemilik jurnal lewat RLS sentiment_analysis yang sudah ada.
ALTER TABLE public.sentiment_analysis ADD COLUMN IF NOT EXISTS emotion TEXT;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'sentiment_analysis_emotion_check') THEN
        ALTER TABLE public.sentiment_analysis ADD CONSTRAINT sentiment_analysis_emotion_check
            CHECK (emotion IS NULL OR emotion IN ('Sedih', 'Marah', 'Takut', 'Senang', 'Cinta'));
    END IF;
END $$;
