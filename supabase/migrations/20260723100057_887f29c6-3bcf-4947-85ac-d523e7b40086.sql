
-- Enums
CREATE TYPE public.app_role AS ENUM ('admin', 'instrutor');
CREATE TYPE public.aula_tipo AS ENUM ('teorica', 'pratica');
CREATE TYPE public.aula_estado AS ENUM ('pendente', 'aceite', 'recusada', 'concluida', 'cancelada');
CREATE TYPE public.pessoa_estado AS ENUM ('ativo', 'inativo');

-- ============ USER ROLES ============
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;

CREATE POLICY "users see own roles" ON public.user_roles FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins manage roles" ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ INSTRUTORES ============
CREATE TABLE public.instrutores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  nome text NOT NULL,
  telefone text,
  email text,
  estado public.pessoa_estado NOT NULL DEFAULT 'ativo',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.instrutores TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.instrutores TO authenticated;
GRANT ALL ON public.instrutores TO service_role;
ALTER TABLE public.instrutores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "instrutores publicos" ON public.instrutores FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin gere instrutores" ON public.instrutores FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ ALUNOS ============
CREATE TABLE public.alunos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome_completo text NOT NULL,
  nif text NOT NULL UNIQUE,
  telefone text,
  email text,
  morada text,
  categoria text NOT NULL DEFAULT 'B',
  instrutor_id uuid REFERENCES public.instrutores(id) ON DELETE SET NULL,
  numero_processo text UNIQUE,
  data_inscricao date NOT NULL DEFAULT CURRENT_DATE,
  estado public.pessoa_estado NOT NULL DEFAULT 'ativo',
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.alunos TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.alunos TO authenticated;
GRANT ALL ON public.alunos TO service_role;
ALTER TABLE public.alunos ENABLE ROW LEVEL SECURITY;

-- Aluno público SELECT permite a validação nome+NIF sem login (necessário para o fluxo de marcação)
CREATE POLICY "aluno lookup publico" ON public.alunos FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin gere alunos" ON public.alunos FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ AULAS ============
CREATE TABLE public.aulas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id uuid NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  instrutor_id uuid REFERENCES public.instrutores(id) ON DELETE SET NULL,
  tipo public.aula_tipo NOT NULL,
  data date NOT NULL,
  hora time NOT NULL,
  estado public.aula_estado NOT NULL DEFAULT 'pendente',
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.aulas TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.aulas TO authenticated;
GRANT ALL ON public.aulas TO service_role;
ALTER TABLE public.aulas ENABLE ROW LEVEL SECURITY;

-- Público pode inserir pedidos de marcação e ler as suas próprias aulas via aluno_id (usado pelo cliente para checar duplicados)
CREATE POLICY "publico le aulas" ON public.aulas FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "publico cria aulas" ON public.aulas FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "admin gere aulas" ON public.aulas FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin apaga aulas" ON public.aulas FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
-- Instrutor aceita/recusa APENAS as suas próprias práticas
CREATE POLICY "instrutor atualiza propria pratica" ON public.aulas FOR UPDATE TO authenticated
  USING (
    tipo = 'pratica'
    AND EXISTS (SELECT 1 FROM public.instrutores i WHERE i.id = aulas.instrutor_id AND i.user_id = auth.uid())
  )
  WITH CHECK (
    tipo = 'pratica'
    AND EXISTS (SELECT 1 FROM public.instrutores i WHERE i.id = aulas.instrutor_id AND i.user_id = auth.uid())
  );

CREATE INDEX aulas_data_hora_idx ON public.aulas (data, hora);
CREATE INDEX aulas_instrutor_idx ON public.aulas (instrutor_id);
CREATE INDEX aulas_aluno_idx ON public.aulas (aluno_id);

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.tg_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public
AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER t_alunos_updated BEFORE UPDATE ON public.alunos FOR EACH ROW EXECUTE FUNCTION public.tg_updated_at();
CREATE TRIGGER t_instrutores_updated BEFORE UPDATE ON public.instrutores FOR EACH ROW EXECUTE FUNCTION public.tg_updated_at();
CREATE TRIGGER t_aulas_updated BEFORE UPDATE ON public.aulas FOR EACH ROW EXECUTE FUNCTION public.tg_updated_at();

-- Seed: 4 instrutores solicitados
INSERT INTO public.instrutores (nome, email) VALUES
  ('António Magalhães', 'antonio.magalhaes@escolabastos.pt'),
  ('Joana Brito', 'joana.brito@escolabastos.pt'),
  ('Joel Sousa', 'joel.sousa@escolabastos.pt'),
  ('Pedro Santos', 'pedro.santos@escolabastos.pt');

-- Seed: 3 alunos de exemplo (para testar o fluxo de marcação)
INSERT INTO public.alunos (nome_completo, nif, telefone, email, categoria, numero_processo) VALUES
  ('Maria Silva', '123456789', '912345678', 'maria.silva@example.pt', 'B', 'P-2024-001'),
  ('João Oliveira', '234567890', '913456789', 'joao.oliveira@example.pt', 'B', 'P-2024-002'),
  ('Rita Pereira', '345678901', '914567890', 'rita.pereira@example.pt', 'A', 'P-2024-003');
