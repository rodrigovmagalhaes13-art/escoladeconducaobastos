CREATE POLICY "admin cria aulas" ON public.aulas
FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));