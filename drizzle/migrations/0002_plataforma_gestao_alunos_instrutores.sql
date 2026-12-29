CREATE TYPE public.conta_estado AS ENUM ('pendente','aprovada','recusada');
CREATE TYPE public.exame_tipo AS ENUM ('teorico','pratico');
CREATE TYPE public.exame_estado AS ENUM ('por_marcar','marcado','aprovado','reprovado');

-- ===== PERFIS =====
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome_completo text NOT NULL DEFAULT '',
  email text,
  telefone text,
  estado public.conta_estado NOT NULL DEFAULT 'pendente',
  politica_aceite_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "perfil proprio ou admin" ON public.profiles FOR SELECT TO authenticated
  USING (id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX profiles_estado_idx ON public.profiles (estado);
CREATE TRIGGER t_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.tg_updated_at();

INSERT INTO public.profiles (id, nome_completo, email, estado)
SELECT u.id,
       coalesce(i.nome, u.raw_user_meta_data->>'nome_completo', split_part(u.email, '@', 1)),
       u.email,
       CASE WHEN EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = u.id) THEN 'aprovada'::public.conta_estado ELSE 'pendente'::public.conta_estado END
FROM auth.users u
LEFT JOIN public.instrutores i ON i.user_id = u.id
ON CONFLICT (id) DO NOTHING;

CREATE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, nome_completo, email, politica_aceite_em)
  VALUES (NEW.id, coalesce(btrim(NEW.raw_user_meta_data->>'nome_completo'), ''), NEW.email, now())
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ===== ALUNOS =====
ALTER TABLE public.alunos
  ADD COLUMN user_id uuid UNIQUE,
  ADD COLUMN aulas_teoricas_necessarias integer NOT NULL DEFAULT 28,
  ADD COLUMN aulas_praticas_necessarias integer NOT NULL DEFAULT 32,
  ADD COLUMN teoricas_anteriores integer NOT NULL DEFAULT 0,
  ADD COLUMN praticas_anteriores integer NOT NULL DEFAULT 0,
  ADD COLUMN pode_escolher_instrutor boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS alunos_instrutor_id_idx ON public.alunos (instrutor_id);
CREATE INDEX IF NOT EXISTS aulas_aluno_id_idx ON public.aulas (aluno_id, data);
CREATE INDEX IF NOT EXISTS aulas_instrutor_id_idx ON public.aulas (instrutor_id, data);
CREATE INDEX IF NOT EXISTS instrutores_user_id_idx ON public.instrutores (user_id);

-- ===== FUNÇÕES AUXILIARES =====
CREATE FUNCTION public.meu_aluno_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.alunos WHERE user_id = auth.uid() LIMIT 1
$$;
CREATE FUNCTION public.meu_instrutor_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.instrutores WHERE user_id = auth.uid() LIMIT 1
$$;
CREATE FUNCTION public.meus_alunos_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT a.id FROM public.alunos a JOIN public.instrutores i ON i.id = a.instrutor_id WHERE i.user_id = auth.uid()
$$;
CREATE FUNCTION public.conta_aprovada() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND estado = 'aprovada')
$$;

DROP POLICY "instrutor le seus alunos" ON public.alunos;
CREATE POLICY "aluno le a sua ficha" ON public.alunos FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY "instrutor atualiza propria pratica" ON public.aulas;
CREATE POLICY "aluno le as suas aulas" ON public.aulas FOR SELECT TO authenticated
  USING (aluno_id = (select public.meu_aluno_id()));

-- ===== DISPONIBILIDADE DOS INSTRUTORES =====
CREATE TABLE public.instrutor_disponibilidade (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instrutor_id uuid NOT NULL REFERENCES public.instrutores(id) ON DELETE CASCADE,
  dia_semana smallint NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),
  hora time NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (instrutor_id, dia_semana, hora)
);
GRANT SELECT, INSERT, DELETE ON public.instrutor_disponibilidade TO authenticated;
GRANT ALL ON public.instrutor_disponibilidade TO service_role;
ALTER TABLE public.instrutor_disponibilidade ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ver disponibilidade" ON public.instrutor_disponibilidade FOR SELECT TO authenticated USING (true);
CREATE POLICY "criar disponibilidade" ON public.instrutor_disponibilidade FOR INSERT TO authenticated
  WITH CHECK (instrutor_id = (select public.meu_instrutor_id()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "apagar disponibilidade" ON public.instrutor_disponibilidade FOR DELETE TO authenticated
  USING (instrutor_id = (select public.meu_instrutor_id()) OR (select public.has_role((select auth.uid()), 'admin')));

INSERT INTO public.instrutor_disponibilidade (instrutor_id, dia_semana, hora)
SELECT i.id, d, h::time
FROM public.instrutores i
CROSS JOIN generate_series(1, 6) d
CROSS JOIN unnest(ARRAY['09:00','10:00','11:00','12:00','14:00','15:00','16:00','17:00','18:00']) h;

-- ===== HORÁRIOS TEÓRICOS =====
CREATE TABLE public.horarios_teoricos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  etiqueta text NOT NULL,
  dia_semana smallint NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),
  hora_inicio time NOT NULL,
  hora_fim time NOT NULL,
  capacidade integer NOT NULL DEFAULT 20 CHECK (capacidade > 0),
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (dia_semana, hora_inicio)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.horarios_teoricos TO authenticated;
GRANT ALL ON public.horarios_teoricos TO service_role;
ALTER TABLE public.horarios_teoricos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ver horarios teoricos" ON public.horarios_teoricos FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin cria horarios teoricos" ON public.horarios_teoricos FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin altera horarios teoricos" ON public.horarios_teoricos FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin apaga horarios teoricos" ON public.horarios_teoricos FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

INSERT INTO public.horarios_teoricos (etiqueta, dia_semana, hora_inicio, hora_fim) VALUES
  ('Manhã', 1, '11:00', '13:00'), ('Manhã', 3, '11:00', '13:00'), ('Manhã', 5, '11:00', '13:00'),
  ('Tarde', 1, '16:00', '18:00'), ('Tarde', 2, '16:00', '18:00'), ('Tarde', 3, '16:00', '18:00'), ('Tarde', 4, '16:00', '18:00'),
  ('Pós-Laboral', 2, '18:00', '20:00'), ('Pós-Laboral', 4, '18:00', '20:00');

-- ===== EXAMES =====
CREATE TABLE public.exames (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id uuid NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  tipo public.exame_tipo NOT NULL,
  data date,
  estado public.exame_estado NOT NULL DEFAULT 'por_marcar',
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX exames_aluno_id_idx ON public.exames (aluno_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.exames TO authenticated;
GRANT ALL ON public.exames TO service_role;
ALTER TABLE public.exames ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ver exames" ON public.exames FOR SELECT TO authenticated
  USING (aluno_id = (select public.meu_aluno_id()) OR aluno_id IN (select public.meus_alunos_ids()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin cria exames" ON public.exames FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin altera exames" ON public.exames FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin apaga exames" ON public.exames FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE TRIGGER t_exames_updated BEFORE UPDATE ON public.exames FOR EACH ROW EXECUTE FUNCTION public.tg_updated_at();

-- ===== OBSERVAÇÕES DOS INSTRUTORES =====
CREATE TABLE public.observacoes_alunos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id uuid NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  instrutor_id uuid REFERENCES public.instrutores(id) ON DELETE SET NULL,
  autor_id uuid NOT NULL DEFAULT auth.uid(),
  texto text NOT NULL CHECK (length(btrim(texto)) > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX observacoes_alunos_aluno_idx ON public.observacoes_alunos (aluno_id, created_at DESC);
CREATE INDEX observacoes_alunos_instrutor_idx ON public.observacoes_alunos (instrutor_id);
GRANT SELECT, INSERT, DELETE ON public.observacoes_alunos TO authenticated;
GRANT ALL ON public.observacoes_alunos TO service_role;
ALTER TABLE public.observacoes_alunos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ver observacoes" ON public.observacoes_alunos FOR SELECT TO authenticated
  USING (aluno_id IN (select public.meus_alunos_ids()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "criar observacoes" ON public.observacoes_alunos FOR INSERT TO authenticated
  WITH CHECK (autor_id = (select auth.uid()) AND (
    (aluno_id IN (select public.meus_alunos_ids()) AND instrutor_id = (select public.meu_instrutor_id()))
    OR (select public.has_role((select auth.uid()), 'admin'))));
CREATE POLICY "apagar observacoes" ON public.observacoes_alunos FOR DELETE TO authenticated
  USING (autor_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));

-- ===== NOTIFICAÇÕES =====
CREATE TABLE public.notificacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  tipo text NOT NULL,
  titulo text NOT NULL,
  mensagem text NOT NULL DEFAULT '',
  lida boolean NOT NULL DEFAULT false,
  aula_id uuid REFERENCES public.aulas(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notificacoes_user_idx ON public.notificacoes (user_id, created_at DESC);
CREATE INDEX notificacoes_aula_idx ON public.notificacoes (aula_id);
CREATE UNIQUE INDEX notificacoes_lembrete_unico ON public.notificacoes (user_id, aula_id) WHERE tipo = 'lembrete';
GRANT SELECT ON public.notificacoes TO authenticated;
GRANT UPDATE (lida) ON public.notificacoes TO authenticated;
GRANT ALL ON public.notificacoes TO service_role;
ALTER TABLE public.notificacoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ver as minhas notificacoes" ON public.notificacoes FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "marcar as minhas notificacoes" ON public.notificacoes FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

-- ===== AVISOS =====
CREATE TABLE public.avisos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo text NOT NULL,
  mensagem text NOT NULL,
  publicado_por uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.avisos TO authenticated;
GRANT ALL ON public.avisos TO service_role;
ALTER TABLE public.avisos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ver avisos" ON public.avisos FOR SELECT TO authenticated
  USING ((select public.conta_aprovada()));
CREATE POLICY "admin cria avisos" ON public.avisos FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin altera avisos" ON public.avisos FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin apaga avisos" ON public.avisos FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

-- ===== REGISTO DE ALTERAÇÕES ADMINISTRATIVAS =====
CREATE TABLE public.registos_admin (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  autor_id uuid,
  acao text NOT NULL,
  entidade text NOT NULL,
  entidade_id uuid,
  campos jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX registos_admin_created_idx ON public.registos_admin (created_at DESC);
GRANT SELECT ON public.registos_admin TO authenticated;
GRANT ALL ON public.registos_admin TO service_role;
ALTER TABLE public.registos_admin ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin ve registos" ON public.registos_admin FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE FUNCTION public.tg_registo_admin() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row jsonb;
  v_campos jsonb;
BEGIN
  IF v_uid IS NULL OR NOT public.has_role(v_uid, 'admin') THEN
    RETURN NULL;
  END IF;
  IF TG_OP = 'DELETE' THEN
    v_row := to_jsonb(OLD);
  ELSE
    v_row := to_jsonb(NEW);
  END IF;
  IF TG_OP = 'UPDATE' THEN
    SELECT jsonb_agg(n.key) INTO v_campos
      FROM jsonb_each(to_jsonb(NEW)) n
     WHERE n.key <> 'updated_at' AND (to_jsonb(OLD) -> n.key) IS DISTINCT FROM n.value;
    IF v_campos IS NULL THEN RETURN NULL; END IF;
  END IF;
  INSERT INTO public.registos_admin (autor_id, acao, entidade, entidade_id, campos)
  VALUES (v_uid, TG_OP, TG_TABLE_NAME, (v_row ->> 'id')::uuid, v_campos);
  RETURN NULL;
END $$;

CREATE TRIGGER t_alunos_registo AFTER INSERT OR UPDATE OR DELETE ON public.alunos FOR EACH ROW EXECUTE FUNCTION public.tg_registo_admin();
CREATE TRIGGER t_instrutores_registo AFTER INSERT OR UPDATE OR DELETE ON public.instrutores FOR EACH ROW EXECUTE FUNCTION public.tg_registo_admin();
CREATE TRIGGER t_aulas_registo AFTER INSERT OR UPDATE OR DELETE ON public.aulas FOR EACH ROW EXECUTE FUNCTION public.tg_registo_admin();
CREATE TRIGGER t_exames_registo AFTER INSERT OR UPDATE OR DELETE ON public.exames FOR EACH ROW EXECUTE FUNCTION public.tg_registo_admin();
CREATE TRIGGER t_user_roles_registo AFTER INSERT OR UPDATE OR DELETE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.tg_registo_admin();
CREATE TRIGGER t_profiles_registo AFTER UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.tg_registo_admin();
CREATE TRIGGER t_horarios_registo AFTER INSERT OR UPDATE OR DELETE ON public.horarios_teoricos FOR EACH ROW EXECUTE FUNCTION public.tg_registo_admin();
CREATE TRIGGER t_avisos_registo AFTER INSERT OR UPDATE OR DELETE ON public.avisos FOR EACH ROW EXECUTE FUNCTION public.tg_registo_admin();

-- ===== PROGRESSO =====
CREATE VIEW public.progresso_formacao WITH (security_invoker = true) AS
SELECT a.id AS aluno_id,
       a.aulas_teoricas_necessarias AS teoricas_necessarias,
       a.aulas_praticas_necessarias AS praticas_necessarias,
       a.teoricas_anteriores + (SELECT count(*) FROM public.aulas au WHERE au.aluno_id = a.id AND au.tipo = 'teorica' AND au.estado = 'concluida')::int AS teoricas_realizadas,
       a.praticas_anteriores + (SELECT count(*) FROM public.aulas au WHERE au.aluno_id = a.id AND au.tipo = 'pratica' AND au.estado = 'concluida')::int AS praticas_realizadas
FROM public.alunos a;
GRANT SELECT ON public.progresso_formacao TO authenticated;
GRANT ALL ON public.progresso_formacao TO service_role;

-- ===== NOTIFICAR =====
CREATE FUNCTION public.notificar(_user_id uuid, _tipo text, _titulo text, _mensagem text, _aula_id uuid DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _user_id IS NULL THEN RETURN; END IF;
  INSERT INTO public.notificacoes (user_id, tipo, titulo, mensagem, aula_id)
  VALUES (_user_id, _tipo, _titulo, _mensagem, _aula_id)
  ON CONFLICT DO NOTHING;
END $$;

CREATE FUNCTION public.tg_aulas_notificar() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_aluno_user uuid;
  v_aluno_nome text;
  v_inst_user uuid;
  v_txt text;
BEGIN
  SELECT user_id, nome_completo INTO v_aluno_user, v_aluno_nome FROM public.alunos WHERE id = NEW.aluno_id;
  SELECT user_id INTO v_inst_user FROM public.instrutores WHERE id = NEW.instrutor_id;
  v_txt := 'aula ' || CASE WHEN NEW.tipo = 'teorica' THEN 'teórica' ELSE 'prática' END
           || ' de ' || to_char(NEW.data, 'DD/MM/YYYY') || ' às ' || to_char(NEW.hora, 'HH24:MI');

  IF TG_OP = 'INSERT' THEN
    IF NEW.tipo = 'pratica' AND NEW.estado = 'pendente' AND v_inst_user IS DISTINCT FROM v_uid THEN
      PERFORM public.notificar(v_inst_user, 'nova_marcacao', 'Novo pedido de aula prática',
        coalesce(v_aluno_nome, 'Um aluno') || ' pediu uma ' || v_txt || '.', NEW.id);
    END IF;
    IF v_aluno_user IS DISTINCT FROM v_uid AND NEW.estado IN ('pendente', 'aceite') THEN
      PERFORM public.notificar(v_aluno_user, 'aula_marcada', 'Nova aula marcada',
        'A escola marcou-lhe uma ' || v_txt || '.', NEW.id);
    END IF;
    RETURN NULL;
  END IF;

  IF NEW.estado IS DISTINCT FROM OLD.estado THEN
    IF NEW.estado = 'aceite' THEN
      PERFORM public.notificar(v_aluno_user, 'aula_aceite', 'Aula aceite', 'A sua ' || v_txt || ' foi confirmada.', NEW.id);
    ELSIF NEW.estado = 'recusada' THEN
      PERFORM public.notificar(v_aluno_user, 'aula_recusada', 'Aula recusada', 'A sua ' || v_txt || ' foi recusada. Escolha outro horário.', NEW.id);
    ELSIF NEW.estado = 'cancelada' THEN
      IF v_aluno_user IS DISTINCT FROM v_uid THEN
        PERFORM public.notificar(v_aluno_user, 'aula_cancelada', 'Aula cancelada', 'A sua ' || v_txt || ' foi cancelada.', NEW.id);
      END IF;
      IF v_inst_user IS DISTINCT FROM v_uid THEN
        PERFORM public.notificar(v_inst_user, 'aula_cancelada', 'Aula cancelada',
          'A ' || v_txt || ' de ' || coalesce(v_aluno_nome, 'um aluno') || ' foi cancelada.', NEW.id);
      END IF;
    END IF;
  END IF;

  IF NEW.data IS DISTINCT FROM OLD.data OR NEW.hora IS DISTINCT FROM OLD.hora THEN
    IF v_aluno_user IS DISTINCT FROM v_uid THEN
      PERFORM public.notificar(v_aluno_user, 'alteracao_horario', 'Alteração de horário', 'A sua aula passou para: ' || v_txt || '.', NEW.id);
    END IF;
    IF v_inst_user IS DISTINCT FROM v_uid THEN
      PERFORM public.notificar(v_inst_user, 'alteracao_horario', 'Alteração de horário',
        'A aula de ' || coalesce(v_aluno_nome, 'um aluno') || ' passou para: ' || v_txt || '.', NEW.id);
    END IF;
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER t_aulas_notificar AFTER INSERT OR UPDATE ON public.aulas FOR EACH ROW EXECUTE FUNCTION public.tg_aulas_notificar();

CREATE FUNCTION public.tg_alunos_notificar() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_nome text;
BEGIN
  IF NEW.instrutor_id IS DISTINCT FROM OLD.instrutor_id AND NEW.user_id IS NOT NULL THEN
    SELECT nome INTO v_nome FROM public.instrutores WHERE id = NEW.instrutor_id;
    PERFORM public.notificar(NEW.user_id, 'alteracao_instrutor', 'Alteração de instrutor',
      CASE WHEN v_nome IS NULL THEN 'Deixou de ter um instrutor atribuído.' ELSE 'O seu instrutor passou a ser ' || v_nome || '.' END);
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER t_alunos_notificar AFTER UPDATE ON public.alunos FOR EACH ROW EXECUTE FUNCTION public.tg_alunos_notificar();

-- ===== CONTAS =====
CREATE FUNCTION public.validar_conta(_user_id uuid, _papel public.app_role, _ficha_id uuid DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_email text;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Sem permissão' USING ERRCODE = '42501';
  END IF;
  SELECT email INTO v_email FROM public.profiles WHERE id = _user_id;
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
  UPDATE public.profiles SET estado = 'aprovada' WHERE id = _user_id;
  PERFORM public.notificar(_user_id, 'conta_aprovada', 'Conta aprovada', 'A secretaria validou a sua conta. Já pode utilizar a plataforma.');
END $$;

CREATE FUNCTION public.recusar_conta(_user_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Sem permissão' USING ERRCODE = '42501';
  END IF;
  IF _user_id = auth.uid() THEN
    RAISE EXCEPTION 'Não pode recusar a sua própria conta' USING ERRCODE = '22023';
  END IF;
  DELETE FROM public.user_roles WHERE user_id = _user_id;
  UPDATE public.alunos SET user_id = NULL WHERE user_id = _user_id;
  UPDATE public.instrutores SET user_id = NULL WHERE user_id = _user_id;
  UPDATE public.profiles SET estado = 'recusada' WHERE id = _user_id;
END $$;

CREATE FUNCTION public.atualizar_meu_perfil(_nome text, _telefone text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sem sessão' USING ERRCODE = '28000'; END IF;
  IF length(btrim(coalesce(_nome, ''))) < 3 THEN RAISE EXCEPTION 'Indique o nome completo' USING ERRCODE = '22023'; END IF;
  UPDATE public.profiles SET nome_completo = btrim(_nome), telefone = nullif(btrim(coalesce(_telefone, '')), '') WHERE id = auth.uid();
  UPDATE public.alunos SET telefone = nullif(btrim(coalesce(_telefone, '')), '') WHERE user_id = auth.uid();
END $$;

CREATE FUNCTION public.enviar_notificacao(_user_id uuid, _titulo text, _mensagem text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Sem permissão' USING ERRCODE = '42501';
  END IF;
  IF length(btrim(coalesce(_titulo, ''))) = 0 THEN RAISE EXCEPTION 'Indique o título' USING ERRCODE = '22023'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _user_id) THEN
    RAISE EXCEPTION 'Destinatário sem conta' USING ERRCODE = '22023';
  END IF;
  PERFORM public.notificar(_user_id, 'aviso_secretaria', btrim(_titulo), btrim(coalesce(_mensagem, '')));
END $$;

CREATE FUNCTION public.gerar_lembretes() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_aluno uuid := public.meu_aluno_id();
BEGIN
  IF v_aluno IS NULL THEN RETURN; END IF;
  INSERT INTO public.notificacoes (user_id, tipo, titulo, mensagem, aula_id)
  SELECT auth.uid(), 'lembrete', 'Lembrete de aula',
         'Tem uma aula ' || CASE WHEN au.tipo = 'teorica' THEN 'teórica' ELSE 'prática' END
           || ' em ' || to_char(au.data, 'DD/MM/YYYY') || ' às ' || to_char(au.hora, 'HH24:MI') || '.', au.id
    FROM public.aulas au
   WHERE au.aluno_id = v_aluno AND au.estado = 'aceite'
     AND ((au.data::timestamp + au.hora) AT TIME ZONE 'Europe/Lisbon') BETWEEN now() AND now() + interval '24 hours'
  ON CONFLICT DO NOTHING;
END $$;

-- ===== MARCAÇÕES =====
CREATE FUNCTION public.marcar_aula_teorica(_data date, _hora time) RETURNS uuid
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
  IF v_start <= now() THEN
    RAISE EXCEPTION 'Esta aula já começou.' USING ERRCODE = '22023';
  END IF;
  IF v_start - now() > interval '24 hours' THEN
    RAISE EXCEPTION 'As aulas teóricas só podem ser marcadas nas 24 horas anteriores à aula.' USING ERRCODE = '22023';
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

CREATE FUNCTION public.marcar_aula_pratica(_data date, _hora time, _instrutor_id uuid DEFAULT NULL) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_aluno uuid;
  v_inst uuid;
  v_pode boolean;
  v_start timestamptz;
  v_id uuid;
BEGIN
  SELECT id, instrutor_id, pode_escolher_instrutor INTO v_aluno, v_inst, v_pode FROM public.alunos WHERE user_id = auth.uid();
  IF v_aluno IS NULL OR NOT public.conta_aprovada() THEN
    RAISE EXCEPTION 'A sua conta ainda não foi validada pela secretaria.' USING ERRCODE = '42501';
  END IF;
  IF _instrutor_id IS NOT NULL AND _instrutor_id IS DISTINCT FROM v_inst THEN
    IF NOT v_pode THEN
      RAISE EXCEPTION 'Não está autorizado a escolher outro instrutor.' USING ERRCODE = '42501';
    END IF;
    v_inst := _instrutor_id;
  END IF;
  IF v_inst IS NULL THEN
    RAISE EXCEPTION 'Ainda não tem um instrutor atribuído. Contacte a escola.' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.instrutores WHERE id = v_inst AND estado = 'ativo') THEN
    RAISE EXCEPTION 'O instrutor não está disponível. Contacte a escola.' USING ERRCODE = '22023';
  END IF;
  v_start := (_data::timestamp + _hora) AT TIME ZONE 'Europe/Lisbon';
  IF v_start - now() < interval '48 hours' THEN
    RAISE EXCEPTION 'As aulas práticas exigem 48 horas de antecedência.' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.instrutor_disponibilidade WHERE instrutor_id = v_inst AND dia_semana = extract(dow FROM _data)::int AND hora = _hora) THEN
    RAISE EXCEPTION 'O instrutor não tem disponibilidade nesse horário.' USING ERRCODE = '22023';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('pratica:' || v_inst::text || ':' || _data::text || ':' || _hora::text));
  IF EXISTS (SELECT 1 FROM public.aulas WHERE tipo = 'pratica' AND instrutor_id = v_inst AND data = _data AND hora = _hora AND estado IN ('pendente', 'aceite', 'concluida')) THEN
    RAISE EXCEPTION 'Esse horário já está ocupado.' USING ERRCODE = '23505';
  END IF;
  IF EXISTS (SELECT 1 FROM public.aulas WHERE aluno_id = v_aluno AND data = _data AND hora = _hora AND estado IN ('pendente', 'aceite')) THEN
    RAISE EXCEPTION 'Já tem uma aula marcada para este horário.' USING ERRCODE = '23505';
  END IF;
  INSERT INTO public.aulas (aluno_id, instrutor_id, tipo, data, hora, estado) VALUES (v_aluno, v_inst, 'pratica', _data, _hora, 'pendente') RETURNING id INTO v_id;
  RETURN v_id;
END $$;

CREATE FUNCTION public.cancelar_minha_aula(_aula_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_aluno uuid := public.meu_aluno_id();
  v_data date; v_hora time; v_estado public.aula_estado;
BEGIN
  SELECT data, hora, estado INTO v_data, v_hora, v_estado FROM public.aulas WHERE id = _aula_id AND aluno_id = v_aluno FOR UPDATE;
  IF NOT FOUND OR v_aluno IS NULL THEN
    RAISE EXCEPTION 'Aula não encontrada.' USING ERRCODE = '22023';
  END IF;
  IF v_estado NOT IN ('pendente', 'aceite') THEN
    RAISE EXCEPTION 'Esta aula já não pode ser cancelada.' USING ERRCODE = '22023';
  END IF;
  IF ((v_data::timestamp + v_hora) AT TIME ZONE 'Europe/Lisbon') - now() < interval '24 hours' THEN
    RAISE EXCEPTION 'Só é possível cancelar até 24 horas antes da aula.' USING ERRCODE = '22023';
  END IF;
  UPDATE public.aulas SET estado = 'cancelada' WHERE id = _aula_id;
END $$;

CREATE FUNCTION public.horas_pratica(_instrutor_id uuid, _data date) RETURNS TABLE(hora time, ocupada boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT d.hora,
         EXISTS (SELECT 1 FROM public.aulas a WHERE a.tipo = 'pratica' AND a.instrutor_id = d.instrutor_id
                   AND a.data = _data AND a.hora = d.hora AND a.estado IN ('pendente', 'aceite', 'concluida'))
    FROM public.instrutor_disponibilidade d
   WHERE d.instrutor_id = _instrutor_id AND d.dia_semana = extract(dow FROM _data)::int AND public.conta_aprovada()
   ORDER BY d.hora
$$;

-- ===== INSTRUTOR =====
CREATE FUNCTION public.instrutor_alunos() RETURNS TABLE(
  id uuid, nome_completo text, categoria text, numero_processo text, telefone text, email text,
  teoricas_realizadas int, praticas_realizadas int, teoricas_necessarias int, praticas_necessarias int)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT a.id, a.nome_completo, a.categoria, a.numero_processo, a.telefone, a.email,
         a.teoricas_anteriores + (SELECT count(*) FROM public.aulas au WHERE au.aluno_id = a.id AND au.tipo = 'teorica' AND au.estado = 'concluida')::int,
         a.praticas_anteriores + (SELECT count(*) FROM public.aulas au WHERE au.aluno_id = a.id AND au.tipo = 'pratica' AND au.estado = 'concluida')::int,
         a.aulas_teoricas_necessarias, a.aulas_praticas_necessarias
    FROM public.alunos a
   WHERE a.instrutor_id = public.meu_instrutor_id()
   ORDER BY a.nome_completo
$$;

CREATE FUNCTION public.instrutor_aulas() RETURNS TABLE(
  id uuid, data date, hora time, estado public.aula_estado, observacoes text,
  aluno_id uuid, aluno_nome text, aluno_categoria text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT au.id, au.data, au.hora, au.estado, au.observacoes, a.id, a.nome_completo, a.categoria
    FROM public.aulas au JOIN public.alunos a ON a.id = au.aluno_id
   WHERE au.instrutor_id = public.meu_instrutor_id() AND au.tipo = 'pratica'
     AND au.data >= current_date - 120
   ORDER BY au.data, au.hora
$$;

CREATE FUNCTION public.instrutor_atualizar_aula(_aula_id uuid, _estado public.aula_estado DEFAULT NULL, _observacoes text DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_inst uuid := public.meu_instrutor_id();
  v_atual public.aula_estado; v_data date; v_hora time;
BEGIN
  IF v_inst IS NULL THEN
    RAISE EXCEPTION 'Sem permissão' USING ERRCODE = '42501';
  END IF;
  SELECT estado, data, hora INTO v_atual, v_data, v_hora FROM public.aulas
   WHERE id = _aula_id AND instrutor_id = v_inst AND tipo = 'pratica' FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esta aula não lhe está atribuída.' USING ERRCODE = '42501';
  END IF;
  IF _estado IS NOT NULL AND _estado <> v_atual THEN
    IF NOT ((v_atual = 'pendente' AND _estado IN ('aceite', 'recusada'))
         OR (v_atual = 'aceite' AND _estado IN ('concluida', 'falta', 'cancelada'))) THEN
      RAISE EXCEPTION 'Alteração de estado não permitida.' USING ERRCODE = '22023';
    END IF;
    IF _estado IN ('concluida', 'falta') AND ((v_data::timestamp + v_hora) AT TIME ZONE 'Europe/Lisbon') > now() THEN
      RAISE EXCEPTION 'Só pode registar a aula depois de esta ter começado.' USING ERRCODE = '22023';
    END IF;
    UPDATE public.aulas SET estado = _estado WHERE id = _aula_id;
  END IF;
  IF _observacoes IS NOT NULL THEN
    UPDATE public.aulas SET observacoes = nullif(btrim(_observacoes), '') WHERE id = _aula_id;
  END IF;
END $$;

-- ===== PERMISSÕES DAS FUNÇÕES =====
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_registo_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_aulas_notificar() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_alunos_notificar() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notificar(uuid, text, text, text, uuid) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.meu_aluno_id() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.meu_instrutor_id() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.meus_alunos_ids() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.conta_aprovada() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.validar_conta(uuid, public.app_role, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.recusar_conta(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.atualizar_meu_perfil(text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.enviar_notificacao(uuid, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.gerar_lembretes() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.marcar_aula_teorica(date, time) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.marcar_aula_pratica(date, time, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.cancelar_minha_aula(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.horas_pratica(uuid, date) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.instrutor_alunos() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.instrutor_aulas() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.instrutor_atualizar_aula(uuid, public.aula_estado, text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.meu_aluno_id() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.meu_instrutor_id() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.meus_alunos_ids() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.conta_aprovada() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.validar_conta(uuid, public.app_role, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.recusar_conta(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.atualizar_meu_perfil(text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enviar_notificacao(uuid, text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.gerar_lembretes() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.marcar_aula_teorica(date, time) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.marcar_aula_pratica(date, time, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cancelar_minha_aula(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.horas_pratica(uuid, date) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.instrutor_alunos() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.instrutor_aulas() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.instrutor_atualizar_aula(uuid, public.aula_estado, text) TO authenticated, service_role;

-- Marcação antiga sem conta: deixa de estar acessível.
REVOKE ALL ON FUNCTION public.find_or_create_aluno(text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.criar_aula_teorica(uuid, text, date, time) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.criar_aula_pratica(uuid, text, date, time) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cancelar_aula_publica(uuid, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.listar_aulas_aluno(text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.horas_ocupadas_pratica(uuid, date) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.contar_teorica() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.listar_instrutores_publico() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.contar_teorica() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.listar_instrutores_publico() TO authenticated, service_role;
COMMENT ON FUNCTION public.find_or_create_aluno(text, text) IS 'DEPRECATED: substituída pelas contas de aluno';
COMMENT ON FUNCTION public.criar_aula_teorica(uuid, text, date, time) IS 'DEPRECATED: substituída por marcar_aula_teorica';
COMMENT ON FUNCTION public.criar_aula_pratica(uuid, text, date, time) IS 'DEPRECATED: substituída por marcar_aula_pratica';
COMMENT ON FUNCTION public.cancelar_aula_publica(uuid, text, text) IS 'DEPRECATED: substituída por cancelar_minha_aula';
COMMENT ON FUNCTION public.listar_aulas_aluno(text, text) IS 'DEPRECATED: o aluno consulta as aulas na sua área';
COMMENT ON FUNCTION public.horas_ocupadas_pratica(uuid, date) IS 'DEPRECATED: substituída por horas_pratica';