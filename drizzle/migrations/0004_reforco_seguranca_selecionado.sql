-- 1. Ligação ficha <-> conta só através das funções de validação/recusa
CREATE OR REPLACE FUNCTION public.tg_alunos_proteger_conta()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF TG_OP = 'INSERT' AND NEW.user_id IS NOT NULL THEN
      RAISE EXCEPTION 'A conta do aluno só pode ser associada ao validar a conta.' USING ERRCODE = '42501';
    ELSIF TG_OP = 'UPDATE' AND NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'A conta do aluno só pode ser alterada ao validar ou recusar a conta.' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.tg_alunos_proteger_conta() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS t_alunos_proteger_conta ON public.alunos;
CREATE TRIGGER t_alunos_proteger_conta
  BEFORE INSERT OR UPDATE ON public.alunos
  FOR EACH ROW EXECUTE FUNCTION public.tg_alunos_proteger_conta();

-- 2. Aviso de aprovação apenas quando a conta passa a aprovada
CREATE OR REPLACE FUNCTION public.validar_conta(_user_id uuid, _papel app_role, _ficha_id uuid DEFAULT NULL::uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_email text; v_estado public.conta_estado;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Sem permissão' USING ERRCODE = '42501';
  END IF;
  SELECT email, estado INTO v_email, v_estado FROM public.profiles WHERE id = _user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Conta não encontrada' USING ERRCODE = '22023';
  END IF;

  IF _papel = 'aluno' THEN
    IF _ficha_id IS NULL THEN
      RAISE EXCEPTION 'Escolha a ficha do aluno' USING ERRCODE = '22023';
    END IF;
    IF EXISTS (SELECT 1 FROM public.alunos WHERE user_id = _user_id AND id <> _ficha_id) THEN
      RAISE EXCEPTION 'Esta conta já está associada a outra ficha de aluno' USING ERRCODE = '22023';
    END IF;
    UPDATE public.alunos SET user_id = _user_id, email = coalesce(nullif(email, ''), v_email)
     WHERE id = _ficha_id AND (user_id IS NULL OR user_id = _user_id);
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Esta ficha já está associada a outra conta' USING ERRCODE = '22023';
    END IF;
  ELSIF _papel = 'instrutor' THEN
    IF _ficha_id IS NULL THEN
      RAISE EXCEPTION 'Escolha o instrutor' USING ERRCODE = '22023';
    END IF;
    UPDATE public.instrutores SET user_id = _user_id, email = coalesce(nullif(email, ''), v_email)
     WHERE id = _ficha_id AND (user_id IS NULL OR user_id = _user_id);
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Este instrutor já está associado a outra conta' USING ERRCODE = '22023';
    END IF;
  END IF;

  INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, _papel) ON CONFLICT (user_id, role) DO NOTHING;
  IF v_estado IS DISTINCT FROM 'aprovada' THEN
    UPDATE public.profiles SET estado = 'aprovada' WHERE id = _user_id;
    PERFORM public.notificar(_user_id, 'conta_aprovada', 'Conta aprovada', 'A secretaria validou a sua conta. Já pode utilizar a plataforma.');
  END IF;
END $function$;

-- 3. Só contas aprovadas alteram o próprio perfil
CREATE OR REPLACE FUNCTION public.atualizar_meu_perfil(_nome text, _telefone text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sem sessão' USING ERRCODE = '28000'; END IF;
  IF NOT public.conta_aprovada() THEN
    RAISE EXCEPTION 'A sua conta não está ativa.' USING ERRCODE = '42501';
  END IF;
  IF length(btrim(coalesce(_nome, ''))) < 3 THEN RAISE EXCEPTION 'Indique o nome completo' USING ERRCODE = '22023'; END IF;
  UPDATE public.profiles SET nome_completo = btrim(_nome), telefone = nullif(btrim(coalesce(_telefone, '')), '') WHERE id = auth.uid();
  UPDATE public.alunos SET telefone = nullif(btrim(coalesce(_telefone, '')), '') WHERE user_id = auth.uid();
END $function$;

-- 4. Horários suspensos só para a secretaria
DROP POLICY IF EXISTS "ver horarios teoricos" ON public.horarios_teoricos;
CREATE POLICY "ver horarios teoricos" ON public.horarios_teoricos
  FOR SELECT TO authenticated
  USING (ativo OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));

-- 5. Disponibilidade: própria, secretaria, ou instrutores ativos para contas aprovadas
DROP POLICY IF EXISTS "ver disponibilidade" ON public.instrutor_disponibilidade;
CREATE POLICY "ver disponibilidade" ON public.instrutor_disponibilidade
  FOR SELECT TO authenticated
  USING (
    instrutor_id = (SELECT public.meu_instrutor_id())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role))
    OR ((SELECT public.conta_aprovada()) AND instrutor_id IN (SELECT l.id FROM public.listar_instrutores_publico() l))
  );

-- 6. Data de registo das observações fixada pela base de dados
CREATE OR REPLACE FUNCTION public.tg_observacoes_data_registo()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  NEW.created_at := now();
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.tg_observacoes_data_registo() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS t_observacoes_data_registo ON public.observacoes_alunos;
CREATE TRIGGER t_observacoes_data_registo
  BEFORE INSERT ON public.observacoes_alunos
  FOR EACH ROW EXECUTE FUNCTION public.tg_observacoes_data_registo();