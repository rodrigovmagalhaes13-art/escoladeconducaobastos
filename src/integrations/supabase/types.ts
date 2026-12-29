export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      alunos: {
        Row: {
          aulas_praticas_necessarias: number
          aulas_teoricas_necessarias: number
          categoria: string
          created_at: string
          data_inscricao: string
          email: string | null
          estado: Database["public"]["Enums"]["pessoa_estado"]
          id: string
          instrutor_id: string | null
          morada: string | null
          nif: string
          nome_completo: string
          numero_processo: string | null
          observacoes: string | null
          pode_escolher_instrutor: boolean
          praticas_anteriores: number
          telefone: string | null
          teoricas_anteriores: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          aulas_praticas_necessarias?: number
          aulas_teoricas_necessarias?: number
          categoria?: string
          created_at?: string
          data_inscricao?: string
          email?: string | null
          estado?: Database["public"]["Enums"]["pessoa_estado"]
          id?: string
          instrutor_id?: string | null
          morada?: string | null
          nif: string
          nome_completo: string
          numero_processo?: string | null
          observacoes?: string | null
          pode_escolher_instrutor?: boolean
          praticas_anteriores?: number
          telefone?: string | null
          teoricas_anteriores?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          aulas_praticas_necessarias?: number
          aulas_teoricas_necessarias?: number
          categoria?: string
          created_at?: string
          data_inscricao?: string
          email?: string | null
          estado?: Database["public"]["Enums"]["pessoa_estado"]
          id?: string
          instrutor_id?: string | null
          morada?: string | null
          nif?: string
          nome_completo?: string
          numero_processo?: string | null
          observacoes?: string | null
          pode_escolher_instrutor?: boolean
          praticas_anteriores?: number
          telefone?: string | null
          teoricas_anteriores?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "alunos_instrutor_id_fkey"
            columns: ["instrutor_id"]
            isOneToOne: false
            referencedRelation: "instrutores"
            referencedColumns: ["id"]
          },
        ]
      }
      aulas: {
        Row: {
          aluno_id: string
          created_at: string
          data: string
          estado: Database["public"]["Enums"]["aula_estado"]
          hora: string
          id: string
          instrutor_id: string | null
          observacoes: string | null
          tipo: Database["public"]["Enums"]["aula_tipo"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          created_at?: string
          data: string
          estado?: Database["public"]["Enums"]["aula_estado"]
          hora: string
          id?: string
          instrutor_id?: string | null
          observacoes?: string | null
          tipo: Database["public"]["Enums"]["aula_tipo"]
          updated_at?: string
        }
        Update: {
          aluno_id?: string
          created_at?: string
          data?: string
          estado?: Database["public"]["Enums"]["aula_estado"]
          hora?: string
          id?: string
          instrutor_id?: string | null
          observacoes?: string | null
          tipo?: Database["public"]["Enums"]["aula_tipo"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "aulas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aulas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "progresso_formacao"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "aulas_instrutor_id_fkey"
            columns: ["instrutor_id"]
            isOneToOne: false
            referencedRelation: "instrutores"
            referencedColumns: ["id"]
          },
        ]
      }
      avisos: {
        Row: {
          created_at: string
          id: string
          mensagem: string
          publicado_por: string | null
          titulo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mensagem: string
          publicado_por?: string | null
          titulo: string
        }
        Update: {
          created_at?: string
          id?: string
          mensagem?: string
          publicado_por?: string | null
          titulo?: string
        }
        Relationships: []
      }
      exames: {
        Row: {
          aluno_id: string
          created_at: string
          data: string | null
          estado: Database["public"]["Enums"]["exame_estado"]
          id: string
          observacoes: string | null
          tipo: Database["public"]["Enums"]["exame_tipo"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          created_at?: string
          data?: string | null
          estado?: Database["public"]["Enums"]["exame_estado"]
          id?: string
          observacoes?: string | null
          tipo: Database["public"]["Enums"]["exame_tipo"]
          updated_at?: string
        }
        Update: {
          aluno_id?: string
          created_at?: string
          data?: string | null
          estado?: Database["public"]["Enums"]["exame_estado"]
          id?: string
          observacoes?: string | null
          tipo?: Database["public"]["Enums"]["exame_tipo"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exames_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exames_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "progresso_formacao"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      horarios_teoricos: {
        Row: {
          ativo: boolean
          capacidade: number
          created_at: string
          dia_semana: number
          etiqueta: string
          hora_fim: string
          hora_inicio: string
          id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          capacidade?: number
          created_at?: string
          dia_semana: number
          etiqueta: string
          hora_fim: string
          hora_inicio: string
          id?: string
        }
        Update: {
          ativo?: boolean
          capacidade?: number
          created_at?: string
          dia_semana?: number
          etiqueta?: string
          hora_fim?: string
          hora_inicio?: string
          id?: string
        }
        Relationships: []
      }
      instrutor_disponibilidade: {
        Row: {
          created_at: string
          dia_semana: number
          hora: string
          id: string
          instrutor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dia_semana: number
          hora: string
          id?: string
          instrutor_id: string
        }
        Update: {
          created_at?: string
          dia_semana?: number
          hora?: string
          id?: string
          instrutor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "instrutor_disponibilidade_instrutor_id_fkey"
            columns: ["instrutor_id"]
            isOneToOne: false
            referencedRelation: "instrutores"
            referencedColumns: ["id"]
          },
        ]
      }
      instrutores: {
        Row: {
          created_at: string
          email: string | null
          estado: Database["public"]["Enums"]["pessoa_estado"]
          id: string
          nome: string
          telefone: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          estado?: Database["public"]["Enums"]["pessoa_estado"]
          id?: string
          nome: string
          telefone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          estado?: Database["public"]["Enums"]["pessoa_estado"]
          id?: string
          nome?: string
          telefone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      notificacoes: {
        Row: {
          aula_id: string | null
          created_at: string
          id: string
          lida: boolean
          mensagem: string
          tipo: string
          titulo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aula_id?: string | null
          created_at?: string
          id?: string
          lida?: boolean
          mensagem?: string
          tipo: string
          titulo: string
          user_id: string
        }
        Update: {
          aula_id?: string | null
          created_at?: string
          id?: string
          lida?: boolean
          mensagem?: string
          tipo?: string
          titulo?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_aula_id_fkey"
            columns: ["aula_id"]
            isOneToOne: false
            referencedRelation: "aulas"
            referencedColumns: ["id"]
          },
        ]
      }
      observacoes_alunos: {
        Row: {
          aluno_id: string
          autor_id: string
          created_at: string
          id: string
          instrutor_id: string | null
          texto: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          autor_id?: string
          created_at?: string
          id?: string
          instrutor_id?: string | null
          texto: string
        }
        Update: {
          aluno_id?: string
          autor_id?: string
          created_at?: string
          id?: string
          instrutor_id?: string | null
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "observacoes_alunos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "observacoes_alunos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "progresso_formacao"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "observacoes_alunos_instrutor_id_fkey"
            columns: ["instrutor_id"]
            isOneToOne: false
            referencedRelation: "instrutores"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          estado: Database["public"]["Enums"]["conta_estado"]
          id: string
          nome_completo: string
          politica_aceite_em: string | null
          telefone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          estado?: Database["public"]["Enums"]["conta_estado"]
          id: string
          nome_completo?: string
          politica_aceite_em?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          estado?: Database["public"]["Enums"]["conta_estado"]
          id?: string
          nome_completo?: string
          politica_aceite_em?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      registos_admin: {
        Row: {
          acao: string
          autor_id: string | null
          campos: Json | null
          created_at: string
          entidade: string
          entidade_id: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          autor_id?: string | null
          campos?: Json | null
          created_at?: string
          entidade: string
          entidade_id?: string | null
          id?: string
        }
        Update: {
          acao?: string
          autor_id?: string | null
          campos?: Json | null
          created_at?: string
          entidade?: string
          entidade_id?: string | null
          id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      progresso_formacao: {
        Row: {
          aluno_id: string | null
          praticas_necessarias: number | null
          praticas_realizadas: number | null
          teoricas_necessarias: number | null
          teoricas_realizadas: number | null
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          praticas_necessarias?: number | null
          praticas_realizadas?: never
          teoricas_necessarias?: number | null
          teoricas_realizadas?: never
        }
        Update: {
          aluno_id?: string | null
          praticas_necessarias?: number | null
          praticas_realizadas?: never
          teoricas_necessarias?: number | null
          teoricas_realizadas?: never
        }
        Relationships: []
      }
    }
    Functions: {
      atualizar_meu_perfil: {
        Args: { _nome: string; _telefone: string }
        Returns: undefined
      }
      cancelar_aula_publica: {
        Args: { _aula_id: string; _nif: string; _nome: string }
        Returns: undefined
      }
      cancelar_minha_aula: { Args: { _aula_id: string }; Returns: undefined }
      conta_aprovada: { Args: Record<PropertyKey, never>; Returns: boolean }
      contar_teorica: {
        Args: Record<PropertyKey, never>
        Returns: {
          data: string
          hora: string
          ocupacao: number
        }[]
      }
      criar_aula_pratica: {
        Args: { _aluno_id: string; _data: string; _hora: string; _nif: string }
        Returns: string
      }
      criar_aula_teorica: {
        Args: { _aluno_id: string; _data: string; _hora: string; _nif: string }
        Returns: string
      }
      enviar_notificacao: {
        Args: { _mensagem: string; _titulo: string; _user_id: string }
        Returns: undefined
      }
      find_or_create_aluno: {
        Args: { _nif: string; _nome: string }
        Returns: {
          categoria: string
          id: string
          instrutor_id: string
          instrutor_nome: string
          nif: string
          nome_completo: string
        }[]
      }
      gerar_lembretes: { Args: Record<PropertyKey, never>; Returns: undefined }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      horas_ocupadas_pratica: {
        Args: { _data: string; _instrutor_id: string }
        Returns: {
          hora: string
        }[]
      }
      horas_pratica: {
        Args: { _data: string; _instrutor_id: string }
        Returns: {
          hora: string
          ocupada: boolean
        }[]
      }
      instrutor_alunos: {
        Args: Record<PropertyKey, never>
        Returns: {
          categoria: string
          email: string
          id: string
          nome_completo: string
          numero_processo: string
          praticas_necessarias: number
          praticas_realizadas: number
          telefone: string
          teoricas_necessarias: number
          teoricas_realizadas: number
        }[]
      }
      instrutor_atualizar_aula: {
        Args: {
          _aula_id: string
          _estado?: Database["public"]["Enums"]["aula_estado"]
          _observacoes?: string
        }
        Returns: undefined
      }
      instrutor_aulas: {
        Args: Record<PropertyKey, never>
        Returns: {
          aluno_categoria: string
          aluno_id: string
          aluno_nome: string
          data: string
          estado: Database["public"]["Enums"]["aula_estado"]
          hora: string
          id: string
          observacoes: string
        }[]
      }
      listar_aulas_aluno: {
        Args: { _nif: string; _nome: string }
        Returns: {
          data: string
          estado: Database["public"]["Enums"]["aula_estado"]
          hora: string
          id: string
          instrutor_nome: string
          tipo: Database["public"]["Enums"]["aula_tipo"]
        }[]
      }
      listar_instrutores_publico: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          nome: string
        }[]
      }
      marcar_aula_pratica: {
        Args: { _data: string; _hora: string; _instrutor_id?: string }
        Returns: string
      }
      marcar_aula_teorica: {
        Args: { _data: string; _hora: string }
        Returns: string
      }
      meu_aluno_id: { Args: Record<PropertyKey, never>; Returns: string }
      meu_instrutor_id: { Args: Record<PropertyKey, never>; Returns: string }
      meus_alunos_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      notificar: {
        Args: {
          _aula_id?: string
          _mensagem: string
          _tipo: string
          _titulo: string
          _user_id: string
        }
        Returns: undefined
      }
      recusar_conta: { Args: { _user_id: string }; Returns: undefined }
      validar_conta: {
        Args: {
          _ficha_id?: string
          _papel: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "instrutor" | "aluno"
      aula_estado:
        | "pendente"
        | "aceite"
        | "recusada"
        | "concluida"
        | "cancelada"
        | "falta"
      aula_tipo: "teorica" | "pratica"
      conta_estado: "pendente" | "aprovada" | "recusada"
      exame_estado: "por_marcar" | "marcado" | "aprovado" | "reprovado"
      exame_tipo: "teorico" | "pratico"
      pessoa_estado: "ativo" | "inativo"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "instrutor", "aluno"],
      aula_estado: [
        "pendente",
        "aceite",
        "recusada",
        "concluida",
        "cancelada",
        "falta",
      ],
      aula_tipo: ["teorica", "pratica"],
      conta_estado: ["pendente", "aprovada", "recusada"],
      exame_estado: ["por_marcar", "marcado", "aprovado", "reprovado"],
      exame_tipo: ["teorico", "pratico"],
      pessoa_estado: ["ativo", "inativo"],
    },
  },
} as const
