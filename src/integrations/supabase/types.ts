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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      admin_sessions: {
        Row: {
          expires_at: string
          last_activity_at: string
          session_id: string
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at?: string
          last_activity_at?: string
          session_id: string
          started_at?: string
          user_id: string
        }
        Update: {
          expires_at?: string
          last_activity_at?: string
          session_id?: string
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      camera_jobs: {
        Row: {
          address: string | null
          camera_count: number
          checklist: NonNullable<Json>
          completed_at: string | null
          created_at: string
          customer_name: string
          customer_phone: string | null
          dvr_model: string | null
          fee: number | null
          id: string
          installments: number | null
          job_type: string
          maintenance_done_at: string | null
          material_cost: number | null
          notes: string | null
          paid_amount: number | null
          payment_method: string | null
          postponed_to: string | null
          promised_payment_date: string | null
          scheduled_at: string | null
          sort_order: number
          status: string
          steps: NonNullable<Json>
          tracking_code: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          camera_count?: number
          checklist?: NonNullable<Json>
          completed_at?: string | null
          created_at?: string
          customer_name: string
          customer_phone?: string | null
          dvr_model?: string | null
          fee?: number | null
          id?: string
          installments?: number | null
          job_type?: string
          maintenance_done_at?: string | null
          material_cost?: number | null
          notes?: string | null
          paid_amount?: number | null
          payment_method?: string | null
          postponed_to?: string | null
          promised_payment_date?: string | null
          scheduled_at?: string | null
          sort_order?: number
          status?: string
          steps?: NonNullable<Json>
          tracking_code?: string | null
        }
        Update: {
          address?: string | null
          camera_count?: number
          checklist?: NonNullable<Json>
          completed_at?: string | null
          created_at?: string
          customer_name?: string
          customer_phone?: string | null
          dvr_model?: string | null
          fee?: number | null
          id?: string
          installments?: number | null
          job_type?: string
          maintenance_done_at?: string | null
          material_cost?: number | null
          notes?: string | null
          paid_amount?: number | null
          payment_method?: string | null
          postponed_to?: string | null
          promised_payment_date?: string | null
          scheduled_at?: string | null
          sort_order?: number
          status?: string
          steps?: NonNullable<Json>
          tracking_code?: string | null
        }
        Relationships: []
      }
      computer_listings: {
        Row: {
          brand: string | null
          condition: string | null
          cpu: string | null
          created_at: string
          description: string | null
          device_type: string | null
          features: string[]
          gpu: string | null
          id: string
          image_urls: string[]
          is_active: boolean
          model: string | null
          os: string | null
          price: number | null
          ram: string | null
          screen: string | null
          sort_order: number
          stock: number
          storage: string | null
          title: string
          updated_at: string
          warranty: string | null
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          condition?: string | null
          cpu?: string | null
          created_at?: string
          description?: string | null
          device_type?: string | null
          features?: string[]
          gpu?: string | null
          id?: string
          image_urls?: string[]
          is_active?: boolean
          model?: string | null
          os?: string | null
          price?: number | null
          ram?: string | null
          screen?: string | null
          sort_order?: number
          stock?: number
          storage?: string | null
          title: string
          updated_at?: string
          warranty?: string | null
        }
        Update: {
          brand?: string | null
          condition?: string | null
          cpu?: string | null
          created_at?: string
          description?: string | null
          device_type?: string | null
          features?: string[]
          gpu?: string | null
          id?: string
          image_urls?: string[]
          is_active?: boolean
          model?: string | null
          os?: string | null
          price?: number | null
          ram?: string | null
          screen?: string | null
          sort_order?: number
          stock?: number
          storage?: string | null
          title?: string
          updated_at?: string
          warranty?: string | null
        }
        Relationships: []
      }
      computer_sales: {
        Row: {
          accessories: string | null
          brand: string
          buyer_address: string | null
          buyer_name: string | null
          buyer_phone: string | null
          condition: string
          cpu: string | null
          created_at: string
          gpu: string | null
          id: string
          installments: number | null
          invoice_no: string | null
          model: string
          notes: string | null
          os: string | null
          paid_amount: number
          payment_method: string | null
          peripherals: NonNullable<Json>
          promised_payment_date: string | null
          purchase_date: string
          purchase_price: number
          ram_gb: string | null
          sale_date: string | null
          sale_price: number | null
          sale_warranty_months: number | null
          serial_number: string | null
          sort_order: number
          status: string
          storage: string | null
          supplier: string | null
          updated_at: string
          warranty_months: number | null
        }
        ComputedFields: never
        Insert: {
          accessories?: string | null
          brand?: string
          buyer_address?: string | null
          buyer_name?: string | null
          buyer_phone?: string | null
          condition?: string
          cpu?: string | null
          created_at?: string
          gpu?: string | null
          id?: string
          installments?: number | null
          invoice_no?: string | null
          model?: string
          notes?: string | null
          os?: string | null
          paid_amount?: number
          payment_method?: string | null
          peripherals?: NonNullable<Json>
          promised_payment_date?: string | null
          purchase_date?: string
          purchase_price?: number
          ram_gb?: string | null
          sale_date?: string | null
          sale_price?: number | null
          sale_warranty_months?: number | null
          serial_number?: string | null
          sort_order?: number
          status?: string
          storage?: string | null
          supplier?: string | null
          updated_at?: string
          warranty_months?: number | null
        }
        Update: {
          accessories?: string | null
          brand?: string
          buyer_address?: string | null
          buyer_name?: string | null
          buyer_phone?: string | null
          condition?: string
          cpu?: string | null
          created_at?: string
          gpu?: string | null
          id?: string
          installments?: number | null
          invoice_no?: string | null
          model?: string
          notes?: string | null
          os?: string | null
          paid_amount?: number
          payment_method?: string | null
          peripherals?: NonNullable<Json>
          promised_payment_date?: string | null
          purchase_date?: string
          purchase_price?: number
          ram_gb?: string | null
          sale_date?: string | null
          sale_price?: number | null
          sale_warranty_months?: number | null
          serial_number?: string | null
          sort_order?: number
          status?: string
          storage?: string | null
          supplier?: string | null
          updated_at?: string
          warranty_months?: number | null
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          category: string | null
          created_at: string
          description: string
          expense_date: string
          id: string
          installments: number | null
          notes: string | null
          payment_method: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number
          category?: string | null
          created_at?: string
          description: string
          expense_date?: string
          id?: string
          installments?: number | null
          notes?: string | null
          payment_method?: string | null
        }
        Update: {
          amount?: number
          category?: string | null
          created_at?: string
          description?: string
          expense_date?: string
          id?: string
          installments?: number | null
          notes?: string | null
          payment_method?: string | null
        }
        Relationships: []
      }
      material_movements: {
        Row: {
          created_at: string
          id: string
          material_id: string
          movement_type: string
          notes: string | null
          quantity: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          material_id: string
          movement_type: string
          notes?: string | null
          quantity: number
        }
        Update: {
          created_at?: string
          id?: string
          material_id?: string
          movement_type?: string
          notes?: string | null
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "material_movements_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
        ]
      }
      materials: {
        Row: {
          category: string | null
          created_at: string
          current_stock: number
          id: string
          location: string | null
          min_stock: number
          name: string
          notes: string | null
          supplier: string | null
          unit: string
          unit_cost: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          current_stock?: number
          id?: string
          location?: string | null
          min_stock?: number
          name: string
          notes?: string | null
          supplier?: string | null
          unit?: string
          unit_cost?: number | null
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          current_stock?: number
          id?: string
          location?: string | null
          min_stock?: number
          name?: string
          notes?: string | null
          supplier?: string | null
          unit?: string
          unit_cost?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      product_sales: {
        Row: {
          created_at: string
          id: string
          installments: number | null
          notes: string | null
          payment_method: string | null
          product_id: string | null
          product_name: string
          sale_date: string
          sale_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          installments?: number | null
          notes?: string | null
          payment_method?: string | null
          product_id?: string | null
          product_name: string
          sale_date?: string
          sale_price?: number
        }
        Update: {
          created_at?: string
          id?: string
          installments?: number | null
          notes?: string | null
          payment_method?: string | null
          product_id?: string | null
          product_name?: string
          sale_date?: string
          sale_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_sales_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          features: string[] | null
          id: string
          image_urls: string[] | null
          is_active: boolean
          name: string
          price: number | null
          sort_order: number
          stock: number
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          features?: string[] | null
          id?: string
          image_urls?: string[] | null
          is_active?: boolean
          name: string
          price?: number | null
          sort_order?: number
          stock?: number
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          features?: string[] | null
          id?: string
          image_urls?: string[] | null
          is_active?: boolean
          name?: string
          price?: number | null
          sort_order?: number
          stock?: number
        }
        Relationships: []
      }
      reminders: {
        Row: {
          created_at: string
          done_at: string | null
          id: string
          is_done: boolean
          linked_jobs: NonNullable<Json>
          note: string
          priority: string
          remind_at: string | null
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          done_at?: string | null
          id?: string
          is_done?: boolean
          linked_jobs?: NonNullable<Json>
          note?: string
          priority?: string
          remind_at?: string | null
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          done_at?: string | null
          id?: string
          is_done?: boolean
          linked_jobs?: NonNullable<Json>
          note?: string
          priority?: string
          remind_at?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      security_products: {
        Row: {
          brand: string | null
          category: string
          created_at: string
          currency: string
          id: string
          is_active: boolean
          model: string | null
          name: string
          notes: string | null
          price: number
          sort_order: number
          specs: string | null
          stock: number
          supplier: string | null
          updated_at: string
          variation: string | null
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          category?: string
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          model?: string | null
          name: string
          notes?: string | null
          price?: number
          sort_order?: number
          specs?: string | null
          stock?: number
          supplier?: string | null
          updated_at?: string
          variation?: string | null
        }
        Update: {
          brand?: string | null
          category?: string
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          model?: string | null
          name?: string
          notes?: string | null
          price?: number
          sort_order?: number
          specs?: string | null
          stock?: number
          supplier?: string | null
          updated_at?: string
          variation?: string | null
        }
        Relationships: []
      }
      service_jobs: {
        Row: {
          accessories: Json | null
          collected_at: string | null
          completed_at: string | null
          completion_notes: string | null
          created_at: string
          customer_name: string
          customer_phone: string | null
          customer_surname: string
          device_name: string | null
          fee: number | null
          id: string
          installments: number | null
          last_customer_notified_at: string | null
          material_cost: number | null
          notes: string | null
          paid_amount: number | null
          payment_method: string | null
          postponed_to: string | null
          promised_payment_date: string | null
          ready_at: string | null
          rustdesk_id: string | null
          scheduled_at: string | null
          service_type: string
          sort_order: number
          status: string
          steps: Json | null
          tracking_code: string
        }
        ComputedFields: never
        Insert: {
          accessories?: Json | null
          collected_at?: string | null
          completed_at?: string | null
          completion_notes?: string | null
          created_at?: string
          customer_name: string
          customer_phone?: string | null
          customer_surname: string
          device_name?: string | null
          fee?: number | null
          id?: string
          installments?: number | null
          last_customer_notified_at?: string | null
          material_cost?: number | null
          notes?: string | null
          paid_amount?: number | null
          payment_method?: string | null
          postponed_to?: string | null
          promised_payment_date?: string | null
          ready_at?: string | null
          rustdesk_id?: string | null
          scheduled_at?: string | null
          service_type?: string
          sort_order?: number
          status?: string
          steps?: Json | null
          tracking_code: string
        }
        Update: {
          accessories?: Json | null
          collected_at?: string | null
          completed_at?: string | null
          completion_notes?: string | null
          created_at?: string
          customer_name?: string
          customer_phone?: string | null
          customer_surname?: string
          device_name?: string | null
          fee?: number | null
          id?: string
          installments?: number | null
          last_customer_notified_at?: string | null
          material_cost?: number | null
          notes?: string | null
          paid_amount?: number | null
          payment_method?: string | null
          postponed_to?: string | null
          promised_payment_date?: string | null
          ready_at?: string | null
          rustdesk_id?: string | null
          scheduled_at?: string | null
          service_type?: string
          sort_order?: number
          status?: string
          steps?: Json | null
          tracking_code?: string
        }
        Relationships: []
      }
      shopping_list: {
        Row: {
          created_at: string
          estimated_cost: number | null
          id: string
          is_purchased: boolean
          item_name: string
          material_id: string | null
          notes: string | null
          priority: string
          purchased_at: string | null
          quantity: number
          supplier: string | null
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          estimated_cost?: number | null
          id?: string
          is_purchased?: boolean
          item_name: string
          material_id?: string | null
          notes?: string | null
          priority?: string
          purchased_at?: string | null
          quantity?: number
          supplier?: string | null
          unit?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          estimated_cost?: number | null
          id?: string
          is_purchased?: boolean
          item_name?: string
          material_id?: string | null
          notes?: string | null
          priority?: string
          purchased_at?: string | null
          quantity?: number
          supplier?: string | null
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopping_list_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      end_admin_session: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      lookup_tracking: {
        Args: { _code: string; _kind?: string }
        Returns: Json
      }
      start_admin_session: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      touch_admin_session: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
