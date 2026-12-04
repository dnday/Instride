-- Jaga Space Hugging Face tetap bangun (Space gratis tidur setelah 48 jam tanpa lalu lintas).
-- Jadwal GitHub Actions (keep-ai-awake.yml) tidak pernah terpicu di repo ini, jadi ping dipindah ke pg_cron
-- yang sudah terbukti jalan untuk agregasi harian. Setiap 6 jam, menit ke-17. URL Space publik, bukan rahasia.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'pg_cron')
       AND EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'pg_net') THEN
        CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
        CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
        PERFORM cron.schedule('keep-ai-awake', '17 */6 * * *',
                              $job$SELECT net.http_get('https://mnrsu-instride-sentiment.hf.space/', timeout_milliseconds := 120000)$job$);
    ELSE
        RAISE NOTICE 'pg_cron atau pg_net tidak tersedia, ping Space dilewati';
    END IF;
END;
$$;
