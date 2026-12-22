DROP FUNCTION public.criar_aula_pratica(uuid, text, uuid, date, time without time zone);

CREATE FUNCTION public.criar_aula_pratica(
  _aluno_id uuid,
  _nif text,
  _data date,
  _hora time without time zone
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_id uuid;
  v_instrutor_id uuid;
  v_start timestamptz;
BEGIN
  SELECT a.instrutor_id
    INTO v_instrutor_id
    FROM public.alunos a
   WHERE a.id = _aluno_id
     AND a.nif = btrim(_nif);

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Aluno inválido' USING ERRCODE = '28000';
  END IF;

  IF v_instrutor_id IS NULL THEN
    RAISE EXCEPTION 'Ainda não tem um instrutor atribuído. Contacte a escola.' USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.instrutores
     WHERE id = v_instrutor_id AND estado = 'ativo'
  ) THEN
    RAISE EXCEPTION 'O instrutor atribuído não está disponível. Contacte a escola.' USING ERRCODE = '22023';
  END IF;

  v_start := (_data::timestamp + _hora) AT TIME ZONE 'Europe/Lisbon';
  IF v_start - now() < interval '48 hours' THEN
    RAISE EXCEPTION 'Marcação exige 48h de antecedência' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.aulas
     WHERE tipo = 'pratica'
       AND instrutor_id = v_instrutor_id
       AND data = _data
       AND hora = _hora
       AND estado IN ('pendente', 'aceite', 'concluida')
  ) THEN
    RAISE EXCEPTION 'Horário indisponível' USING ERRCODE = '23505';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.aulas
     WHERE aluno_id = _aluno_id
       AND tipo = 'pratica'
       AND data = _data
       AND hora = _hora
       AND estado IN ('pendente', 'aceite')
  ) THEN
    RAISE EXCEPTION 'Já tem um pedido para este horário' USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.aulas(aluno_id, instrutor_id, tipo, data, hora, estado)
    VALUES (_aluno_id, v_instrutor_id, 'pratica', _data, _hora, 'pendente')
    RETURNING id INTO v_id;

  RETURN v_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.criar_aula_pratica(uuid, text, date, time without time zone) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.criar_aula_pratica(uuid, text, date, time without time zone) TO anon, authenticated;

DROP FUNCTION public.find_or_create_aluno(text, text);

CREATE FUNCTION public.find_or_create_aluno(_nome text, _nif text)
RETURNS TABLE(
  id uuid,
  nome_completo text,
  nif text,
  categoria text,
  instrutor_id uuid,
  instrutor_nome text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_nome text := btrim(_nome);
  v_nif text := btrim(_nif);
  v_id uuid;
  v_existing_nome text;
BEGIN
  IF v_nome IS NULL OR length(v_nome) < 3 THEN
    RAISE EXCEPTION 'Nome inválido' USING ERRCODE = '22023';
  END IF;

  IF v_nif !~ '^[0-9]{9}$' THEN
    RAISE EXCEPTION 'NIF inválido' USING ERRCODE = '22023';
  END IF;

  SELECT a.id, a.nome_completo
    INTO v_id, v_existing_nome
    FROM public.alunos a
   WHERE a.nif = v_nif;

  IF v_id IS NOT NULL THEN
    IF lower(btrim(v_existing_nome)) <> lower(v_nome) THEN
      RAISE EXCEPTION 'O NIF indicado já está associado a outro aluno. Verifique os dados.' USING ERRCODE = '22023';
    END IF;
  ELSE
    INSERT INTO public.alunos(nome_completo, nif, categoria)
      VALUES (v_nome, v_nif, 'B')
      RETURNING alunos.id INTO v_id;
  END IF;

  RETURN QUERY
    SELECT a.id, a.nome_completo, a.nif, a.categoria, a.instrutor_id, i.nome
      FROM public.alunos a
      LEFT JOIN public.instrutores i ON i.id = a.instrutor_id
     WHERE a.id = v_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.find_or_create_aluno(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.find_or_create_aluno(text, text) TO anon, authenticated;
