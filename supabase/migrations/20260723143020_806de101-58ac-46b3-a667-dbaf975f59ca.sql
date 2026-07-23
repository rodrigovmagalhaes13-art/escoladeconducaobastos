CREATE OR REPLACE FUNCTION public.find_or_create_aluno(_nome text, _nif text)
 RETURNS TABLE(id uuid, nome_completo text, nif text, categoria text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_nome text := btrim(_nome);
  v_nif  text := btrim(_nif);
  v_id   uuid;
  v_existing_nome text;
BEGIN
  IF v_nome IS NULL OR length(v_nome) < 3 THEN
    RAISE EXCEPTION 'Nome inválido' USING ERRCODE = '22023';
  END IF;
  IF v_nif !~ '^[0-9]{9}$' THEN
    RAISE EXCEPTION 'NIF inválido' USING ERRCODE = '22023';
  END IF;

  SELECT a.id, a.nome_completo INTO v_id, v_existing_nome
    FROM public.alunos a WHERE a.nif = v_nif;

  IF v_id IS NOT NULL THEN
    IF lower(btrim(v_existing_nome)) <> lower(v_nome) THEN
      RAISE EXCEPTION 'O NIF indicado já está associado a outro aluno. Verifique os dados.'
        USING ERRCODE = '22023';
    END IF;
  ELSE
    INSERT INTO public.alunos(nome_completo, nif, categoria)
      VALUES (v_nome, v_nif, 'B')
      RETURNING alunos.id INTO v_id;
  END IF;

  RETURN QUERY
    SELECT a.id, a.nome_completo, a.nif, a.categoria
    FROM public.alunos a WHERE a.id = v_id;
END;
$function$;