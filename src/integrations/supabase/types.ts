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
          telefone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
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
          telefone?: string | null
          updated_at?: string
        }
        Update: {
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
          telefone?: string | null
          updated_at?: string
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
            foreignKeyName: "aulas_instrutor_id_fkey"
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
      [_ in never]: never
    }
    Functions: {
      cancelar_aula_publica: {
        Args: { _aula_id: string; _nif: string; _nome: string }
        Returns: undefined
      }
      contar_teorica: {
        Args: Record<PropertyKey, never>
        Returns: {
          data: string
          hora: string
          ocupacao: number
        }[]
      }
      criar_aula_pratica: {
        Args: {
          _aluno_id: string
          _data: string
          _hora: string
          _instrutor_id: string
          _nif: string
        }
        Returns: string
      }
      criar_aula_teorica: {
        Args: { _aluno_id: string; _data: string; _hora: string; _nif: string }
        Returns: string
      }
      find_or_create_aluno: {
        Args: { _nif: string; _nome: string }
        Returns: {
          categoria: string
          id: string
          nif: string
          nome_completo: string
        }[]
      }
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
    }
    Enums: {
      app_role: "admin" | "instrutor"
      aula_estado:
        | "pendente"
        | "aceite"
        | "recusada"
        | "concluida"
        | "cancelada"
      aula_tipo: "teorica" | "pratica"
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
      app_role: ["admin", "instrutor"],
      aula_estado: ["pendente", "aceite", "recusada", "concluida", "cancelada"],
      aula_tipo: ["teorica", "pratica"],
      pessoa_estado: ["ativo", "inativo"],
    },
  },
} as const
