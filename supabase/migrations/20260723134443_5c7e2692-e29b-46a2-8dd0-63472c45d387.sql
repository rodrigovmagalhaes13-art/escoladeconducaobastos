
GRANT UPDATE ON public.aulas TO anon;

DROP POLICY IF EXISTS "publico cancela aula" ON public.aulas;
CREATE POLICY "publico cancela aula" ON public.aulas
  FOR UPDATE TO anon, authenticated
  USING (estado IN ('pendente','aceite'))
  WITH CHECK (estado = 'cancelada');
