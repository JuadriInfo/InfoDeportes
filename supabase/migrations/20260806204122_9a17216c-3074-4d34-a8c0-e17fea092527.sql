-- 1) feed_sources_status: deja de ser público, solo administradores
DROP POLICY IF EXISTS "Feed status is publicly readable" ON public.feed_sources_status;
REVOKE ALL ON public.feed_sources_status FROM anon;
REVOKE ALL ON public.feed_sources_status FROM authenticated;
GRANT SELECT ON public.feed_sources_status TO authenticated;
GRANT ALL ON public.feed_sources_status TO service_role;

CREATE POLICY "Only admins can read feed status"
ON public.feed_sources_status
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role
  )
);

-- 2) user_source_submissions: escritura solo desde el servidor (service_role)
DROP POLICY IF EXISTS "Only admins can read submissions" ON public.user_source_submissions;
REVOKE ALL ON public.user_source_submissions FROM anon;
REVOKE ALL ON public.user_source_submissions FROM authenticated;
GRANT SELECT ON public.user_source_submissions TO authenticated;
GRANT ALL ON public.user_source_submissions TO service_role;

CREATE POLICY "Only admins can read submissions"
ON public.user_source_submissions
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role
  )
);

-- Sin políticas de INSERT/UPDATE/DELETE: ni anon ni authenticated pueden
-- escribir (incluido el campo "approved"); solo el service_role del servidor.

-- 3) Elimina la función SECURITY DEFINER expuesta en la API
DROP FUNCTION IF EXISTS public.has_role(uuid, app_role);