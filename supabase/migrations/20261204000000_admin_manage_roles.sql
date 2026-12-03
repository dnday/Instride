-- Kelola peran dari aplikasi: hanya admin, lewat dua fungsi SECURITY DEFINER.
-- set_user_role tetap tertutup untuk authenticated; fungsi ini memeriksa peran pemanggil dulu.

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.users WHERE user_id = auth.uid() AND role = 'admin') $$;

-- Daftar akun untuk admin (tanpa akun demo), dicari berdasarkan nama atau email.
CREATE OR REPLACE FUNCTION public.admin_list_users(q text DEFAULT '')
RETURNS TABLE (user_id uuid, name text, email text, role text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'hanya admin' USING ERRCODE = 'insufficient_privilege';
    END IF;
    RETURN QUERY
    SELECT u.user_id, u.name::text, u.email::text, u.role::text
      FROM public.users u
     WHERE u.email NOT LIKE '%@demo.instride.test'
       AND (coalesce(q, '') = '' OR u.name ILIKE '%' || q || '%' OR u.email ILIKE '%' || q || '%')
     ORDER BY CASE u.role WHEN 'admin' THEN 0 WHEN 'konselor' THEN 1 ELSE 2 END, u.name
     LIMIT 200;
END;
$$;

-- Ubah peran akun lain. Admin tidak bisa mengubah perannya sendiri (mencegah tidak ada admin tersisa).
CREATE OR REPLACE FUNCTION public.admin_set_role(target_user_id uuid, new_role text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'hanya admin' USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF target_user_id = auth.uid() THEN
        RAISE EXCEPTION 'tidak bisa mengubah peran sendiri' USING ERRCODE = 'check_violation';
    END IF;
    PERFORM public.set_user_role(target_user_id, new_role);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin(), public.admin_list_users(text), public.admin_set_role(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin(), public.admin_list_users(text), public.admin_set_role(uuid, text) TO authenticated;
