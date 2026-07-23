
-- 1) Remover políticas públicas permissivas
DROP POLICY IF EXISTS "aluno lookup publico" ON public.alunos;
DROP POLICY IF EXISTS "publico le aulas" ON public.aulas;
DROP POLICY IF EXISTS "publico cria aulas" ON public.aulas;
DROP POLICY IF EXISTS "publico cancela aula" ON public.aulas;
DROP POLICY IF EXISTS "instrutores publicos" ON public.instrutores;

-- 2) Instrutor pode ler as suas aulas práticas e os alunos dessas aulas
CREATE POLICY "instrutor le aulas" ON public.aulas
  FOR SELECT TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role)
    OR EXISTS (
      SELECT 1 FROM public.instrutores i
      WHERE i.id = aulas.instrutor_id AND i.user_id = auth.uid()
    )
  );

CREATE POLICY "instrutor le seus alunos" ON public.alunos
  FOR SELECT TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role)
    OR EXISTS (
      SELECT 1 FROM public.aulas a
      JOIN public.instrutores i ON i.id = a.instrutor_id
      WHERE a.aluno_id = alunos.id AND i.user_id = auth.uid()
    )
  );

CREATE POLICY "instrutor le instrutores" ON public.instrutores
  FOR SELECT TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role)
    OR user_id = auth.uid()
  );

-- 3) Revogar has_role a anon/authenticated (só usado dentro de políticas)
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon, authenticated, PUBLIC;

-- 4) Revogar acesso directo à Data API para anon nas tabelas sensíveis
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.alunos FROM anon;
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.aulas FROM anon;
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.instrutores FROM anon;

-- 5) RPCs seguras para o fluxo público de marcação (SECURITY DEFINER com validação)

-- Instrutores públicos: só nome
CREATE OR REPLACE FUNCTION public.listar_instrutores_publico()
RETURNS TABLE(id uuid, nome text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT id, nome FROM public.instrutores WHERE estado = 'ativo' ORDER BY nome;
$$;

-- Ocupação de sessões teóricas
CREATE OR REPLACE FUNCTION public.contar_teorica()
RETURNS TABLE(data date, hora time, ocupacao bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT data, hora, COUNT(*)::bigint
  FROM public.aulas
  WHERE tipo = 'teorica' AND estado IN ('pendente','aceite','concluida')
  GROUP BY data, hora;
$$;

-- Horas ocupadas por instrutor num dia
CREATE OR REPLACE FUNCTION public.horas_ocupadas_pratica(_instrutor_id uuid, _data date)
RETURNS TABLE(hora time)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT hora FROM public.aulas
  WHERE tipo = 'pratica'
    AND instrutor_id = _instrutor_id
    AND data = _data
    AND estado IN ('pendente','aceite','concluida');
$$;

-- Encontrar ou criar aluno (identificação pública por nome+NIF)
CREATE OR REPLACE FUNCTION public.find_or_create_aluno(_nome text, _nif text)
RETURNS TABLE(id uuid, nome_completo text, nif text, categoria text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_nome text := btrim(_nome);
  v_nif  text := btrim(_nif);
  v_id   uuid;
BEGIN
  IF v_nome IS NULL OR length(v_nome) < 3 THEN
    RAISE EXCEPTION 'Nome inválido' USING ERRCODE = '22023';
  END IF;
  IF v_nif !~ '^[0-9]{9}$' THEN
    RAISE EXCEPTION 'NIF inválido' USING ERRCODE = '22023';
  END IF;

  SELECT a.id INTO v_id FROM public.alunos a WHERE a.nif = v_nif;
  IF v_id IS NULL THEN
    INSERT INTO public.alunos(nome_completo, nif, categoria)
      VALUES (v_nome, v_nif, 'B')
      RETURNING alunos.id INTO v_id;
  END IF;

  RETURN QUERY
    SELECT a.id, a.nome_completo, a.nif, a.categoria
    FROM public.alunos a WHERE a.id = v_id;
END;
$$;

-- Criar aula teórica (auto-aceite, cap. 20, mín. 48h)
CREATE OR REPLACE FUNCTION public.criar_aula_teorica(_aluno_id uuid, _nif text, _data date, _hora time)
RETURNS uuid
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_count int;
  v_start timestamptz;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.alunos WHERE id = _aluno_id AND nif = btrim(_nif)) THEN
    RAISE EXCEPTION 'Aluno inválido' USING ERRCODE = '28000';
  END IF;

  v_start := (_data::timestamp + _hora) AT TIME ZONE 'Europe/Lisbon';
  IF v_start - now() < interval '48 hours' THEN
    RAISE EXCEPTION 'Marcação exige 48h de antecedência' USING ERRCODE = '22023';
  END IF;

  SELECT COUNT(*) INTO v_count FROM public.aulas
    WHERE tipo='teorica' AND data=_data AND hora=_hora
      AND estado IN ('pendente','aceite','concluida');
  IF v_count >= 20 THEN
    RAISE EXCEPTION 'Sessão completa' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.aulas
    WHERE aluno_id=_aluno_id AND tipo='teorica' AND data=_data AND hora=_hora
      AND estado IN ('pendente','aceite','concluida')
  ) THEN
    RAISE EXCEPTION 'Já tem esta aula marcada' USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.aulas(aluno_id, tipo, data, hora, estado)
    VALUES (_aluno_id, 'teorica', _data, _hora, 'aceite')
    RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

-- Criar pedido de aula prática (pendente, mín. 48h, sem duplicados)
CREATE OR REPLACE FUNCTION public.criar_aula_pratica(_aluno_id uuid, _nif text, _instrutor_id uuid, _data date, _hora time)
RETURNS uuid
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_start timestamptz;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.alunos WHERE id = _aluno_id AND nif = btrim(_nif)) THEN
    RAISE EXCEPTION 'Aluno inválido' USING ERRCODE = '28000';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.instrutores WHERE id = _instrutor_id AND estado='ativo') THEN
    RAISE EXCEPTION 'Instrutor inválido' USING ERRCODE = '22023';
  END IF;

  v_start := (_data::timestamp + _hora) AT TIME ZONE 'Europe/Lisbon';
  IF v_start - now() < interval '48 hours' THEN
    RAISE EXCEPTION 'Marcação exige 48h de antecedência' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.aulas
    WHERE tipo='pratica' AND instrutor_id=_instrutor_id AND data=_data AND hora=_hora
      AND estado IN ('pendente','aceite','concluida')
  ) THEN
    RAISE EXCEPTION 'Horário indisponível' USING ERRCODE = '23505';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.aulas
    WHERE aluno_id=_aluno_id AND tipo='pratica' AND data=_data AND hora=_hora
      AND estado IN ('pendente','aceite')
  ) THEN
    RAISE EXCEPTION 'Já tem um pedido para este horário' USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.aulas(aluno_id, instrutor_id, tipo, data, hora, estado)
    VALUES (_aluno_id, _instrutor_id, 'pratica', _data, _hora, 'pendente')
    RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

-- Listar marcações futuras de um aluno (nome+NIF)
CREATE OR REPLACE FUNCTION public.listar_aulas_aluno(_nome text, _nif text)
RETURNS TABLE(id uuid, tipo aula_tipo, data date, hora time, estado aula_estado, instrutor_nome text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_aluno uuid;
BEGIN
  IF btrim(_nif) !~ '^[0-9]{9}$' THEN
    RAISE EXCEPTION 'NIF inválido' USING ERRCODE = '22023';
  END IF;
  SELECT a.id INTO v_aluno FROM public.alunos a
    WHERE a.nif = btrim(_nif) AND a.nome_completo ILIKE btrim(_nome);
  IF v_aluno IS NULL THEN RETURN; END IF;

  RETURN QUERY
    SELECT au.id, au.tipo, au.data, au.hora, au.estado, i.nome
    FROM public.aulas au
    LEFT JOIN public.instrutores i ON i.id = au.instrutor_id
    WHERE au.aluno_id = v_aluno
      AND au.estado IN ('pendente','aceite')
      AND au.data >= CURRENT_DATE
    ORDER BY au.data, au.hora;
END;
$$;

-- Cancelar aula (aluno via nome+NIF, até 24h antes)
CREATE OR REPLACE FUNCTION public.cancelar_aula_publica(_aula_id uuid, _nome text, _nif text)
RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_data date; v_hora time; v_aluno uuid; v_estado aula_estado;
  v_start timestamptz;
BEGIN
  SELECT au.data, au.hora, au.aluno_id, au.estado
    INTO v_data, v_hora, v_aluno, v_estado
  FROM public.aulas au WHERE au.id = _aula_id;
  IF v_aluno IS NULL THEN
    RAISE EXCEPTION 'Aula não encontrada' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.alunos a
    WHERE a.id = v_aluno AND a.nif = btrim(_nif) AND a.nome_completo ILIKE btrim(_nome)
  ) THEN
    RAISE EXCEPTION 'Identificação inválida' USING ERRCODE = '28000';
  END IF;
  IF v_estado NOT IN ('pendente','aceite') THEN
    RAISE EXCEPTION 'Aula não pode ser cancelada' USING ERRCODE = '22023';
  END IF;
  v_start := (v_data::timestamp + v_hora) AT TIME ZONE 'Europe/Lisbon';
  IF v_start - now() < interval '24 hours' THEN
    RAISE EXCEPTION 'Cancelamento fora do prazo (24h)' USING ERRCODE = '22023';
  END IF;
  UPDATE public.aulas SET estado='cancelada' WHERE id = _aula_id;
END;
$$;

-- Permissões: expor apenas as RPCs necessárias
REVOKE ALL ON FUNCTION public.listar_instrutores_publico() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.contar_teorica() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.horas_ocupadas_pratica(uuid, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.find_or_create_aluno(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.criar_aula_teorica(uuid, text, date, time) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.criar_aula_pratica(uuid, text, uuid, date, time) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.listar_aulas_aluno(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cancelar_aula_publica(uuid, text, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.listar_instrutores_publico() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.contar_teorica() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.horas_ocupadas_pratica(uuid, date) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.find_or_create_aluno(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.criar_aula_teorica(uuid, text, date, time) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.criar_aula_pratica(uuid, text, uuid, date, time) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.listar_aulas_aluno(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cancelar_aula_publica(uuid, text, text) TO anon, authenticated;
