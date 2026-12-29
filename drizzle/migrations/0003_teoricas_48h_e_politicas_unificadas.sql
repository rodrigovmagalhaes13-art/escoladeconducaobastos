CREATE OR REPLACE FUNCTION public.marcar_aula_teorica(_data date, _hora time) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_aluno uuid := public.meu_aluno_id();
  v_cap int;
  v_start timestamptz;
  v_id uuid;
BEGIN
  IF v_aluno IS NULL OR NOT public.conta_aprovada() THEN
    RAISE EXCEPTION 'A sua conta ainda não foi validada pela secretaria.' USING ERRCODE = '42501';
  END IF;
  SELECT capacidade INTO v_cap FROM public.horarios_teoricos
   WHERE ativo AND dia_semana = extract(dow FROM _data)::int AND hora_inicio = _hora;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Não existe aula teórica nesse horário.' USING ERRCODE = '22023';
  END IF;
  v_start := (_data::timestamp + _hora) AT TIME ZONE 'Europe/Lisbon';
  IF v_start - now() < interval '48 hours' THEN
    RAISE EXCEPTION 'As aulas teóricas exigem 48 horas de antecedência.' USING ERRCODE = '22023';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('teorica:' || _data::text || ':' || _hora::text));
  IF EXISTS (SELECT 1 FROM public.aulas WHERE aluno_id = v_aluno AND data = _data AND hora = _hora AND estado IN ('pendente', 'aceite', 'concluida')) THEN
    RAISE EXCEPTION 'Já tem uma aula marcada para este horário.' USING ERRCODE = '23505';
  END IF;
  IF (SELECT count(*) FROM public.aulas WHERE tipo = 'teorica' AND data = _data AND hora = _hora AND estado IN ('pendente', 'aceite', 'concluida')) >= v_cap THEN
    RAISE EXCEPTION 'Já não existem vagas nesta aula.' USING ERRCODE = '23505';
  END IF;
  INSERT INTO public.aulas (aluno_id, tipo, data, hora, estado) VALUES (v_aluno, 'teorica', _data, _hora, 'aceite') RETURNING id INTO v_id;
  RETURN v_id;
END $$;

-- alunos: uma política por comando
DROP POLICY "admin gere alunos" ON public.alunos;
DROP POLICY "aluno le a sua ficha" ON public.alunos;
CREATE POLICY "ler alunos" ON public.alunos FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin cria alunos" ON public.alunos FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin altera alunos" ON public.alunos FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin apaga alunos" ON public.alunos FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

-- aulas: leitura numa única política
DROP POLICY "instrutor le aulas" ON public.aulas;
DROP POLICY "aluno le as suas aulas" ON public.aulas;
CREATE POLICY "ler aulas" ON public.aulas FOR SELECT TO authenticated
  USING (aluno_id = (select public.meu_aluno_id())
      OR instrutor_id = (select public.meu_instrutor_id())
      OR (select public.has_role((select auth.uid()), 'admin')));