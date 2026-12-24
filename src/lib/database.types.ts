
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "courses": {
                  Row: {
                    "code": string,"credit_hours": string,"cross_listed": (string)[],"department_code": string,"id": number,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"credit_hours"?: string,"cross_listed"?: (string)[],"department_code": string,"id"?: never,"title": string
                  }
                  Update: {
                    "code"?: string,"credit_hours"?: string,"cross_listed"?: (string)[],"department_code"?: string,"id"?: never,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "courses_department_code_fkey"
      columns: ["department_code"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["code"]
    }
                  ]
                },"departments": {
                  Row: {
                    "code": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"name": string
                  }
                  Update: {
                    "code"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notes": {
                  Row: {
                    "course_id": number,"created_at": string,"description": string,"download_count": number,"file_name": string,"file_path": string,"file_size": number,"hidden_at": string | null,"id": string,"instructor": string,"rating_avg": number | null,"rating_count": number,"rating_sum": number,"search_text": string,"tags": (string)[],"term": string,"title": string,"type": Database["public"]['Enums']["note_type"],"uploader_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": number,"created_at"?: string,"description"?: string,"download_count"?: number,"file_name": string,"file_path": string,"file_size"?: number,"hidden_at"?: string | null,"id"?: string,"instructor"?: string,"rating_avg"?: never,"rating_count"?: number,"rating_sum"?: number,"search_text"?: string,"tags"?: (string)[],"term"?: string,"title": string,"type": Database["public"]['Enums']["note_type"],"uploader_id"?: string
                  }
                  Update: {
                    "course_id"?: number,"created_at"?: string,"description"?: string,"download_count"?: number,"file_name"?: string,"file_path"?: string,"file_size"?: number,"hidden_at"?: string | null,"id"?: string,"instructor"?: string,"rating_avg"?: never,"rating_count"?: number,"rating_sum"?: number,"search_text"?: string,"tags"?: (string)[],"term"?: string,"title"?: string,"type"?: Database["public"]['Enums']["note_type"],"uploader_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notes_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notes_uploader_id_fkey"
      columns: ["uploader_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "accepted_terms_at": string,"class_year": string,"created_at": string,"display_name": string,"id": string,"major": string,"role": Database["public"]['Enums']["user_role"],"suspended_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_terms_at"?: string,"class_year": string,"created_at"?: string,"display_name": string,"id": string,"major": string,"role"?: Database["public"]['Enums']["user_role"],"suspended_at"?: string | null
                  }
                  Update: {
                    "accepted_terms_at"?: string,"class_year"?: string,"created_at"?: string,"display_name"?: string,"id"?: string,"major"?: string,"role"?: Database["public"]['Enums']["user_role"],"suspended_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"ratings": {
                  Row: {
                    "created_at": string,"note_id": string,"stars": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"note_id": string,"stars": number,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"note_id"?: string,"stars"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ratings_note_id_fkey"
      columns: ["note_id"]
isOneToOne: false
      referencedRelation: "notes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ratings_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reports": {
                  Row: {
                    "created_at": string,"details": string,"id": string,"note_id": string,"reason": Database["public"]['Enums']["report_reason"],"reporter_id": string,"resolved_at": string | null,"resolved_by": string | null,"status": Database["public"]['Enums']["report_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"details"?: string,"id"?: string,"note_id": string,"reason": Database["public"]['Enums']["report_reason"],"reporter_id"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["report_status"]
                  }
                  Update: {
                    "created_at"?: string,"details"?: string,"id"?: string,"note_id"?: string,"reason"?: Database["public"]['Enums']["report_reason"],"reporter_id"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["report_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_note_id_fkey"
      columns: ["note_id"]
isOneToOne: false
      referencedRelation: "notes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_resolved_by_fkey"
      columns: ["resolved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "create_profile":
{ Args: { "accept_terms": boolean,"class_year": string,"display_name": string,"major": string }; Returns: undefined
                           },
"my_account":
{ Args: Record<PropertyKey, never>; Returns: {
              "class_year": string,"display_name": string,"id": string,"major": string,"role": Database["public"]['Enums']["user_role"],"suspended": boolean
            }[]
                           },
"rate_note":
{ Args: { "note_id": string,"stars": number }; Returns: undefined
                           },
"record_download":
{ Args: { "note_id": string }; Returns: undefined
                           },
"resolve_reports":
{ Args: { "note_id": string,"remove_note": boolean }; Returns: undefined
                           },
"restore_note":
{ Args: { "note_id": string }; Returns: undefined
                           },
"signup_email_domains":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           }
          }
          Enums: {
            "note_type": "notes"|"slides"|"summary"|"past_paper","report_reason": "wrong_course"|"poor_quality"|"copyright"|"exam_leak"|"offensive"|"other","report_status": "open"|"dismissed"|"removed","user_role": "student"|"admin"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "note_type": ["notes", "slides", "summary", "past_paper"],"report_reason": ["wrong_course", "poor_quality", "copyright", "exam_leak", "offensive", "other"],"report_status": ["open", "dismissed", "removed"],"user_role": ["student", "admin"]
          }
        }
} as const
