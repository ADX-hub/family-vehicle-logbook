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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          changed_at: string
          changed_by: string | null
          id: number
          new_data: Json | null
          old_data: Json | null
          record_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          changed_at?: string
          changed_by?: string | null
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          changed_at?: string
          changed_by?: string | null
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      correction_requests: {
        Row: {
          created_at: string
          id: string
          proposed_changes: Json | null
          reason: string
          requested_by: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["request_status"]
          target_id: string
          target_table: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          proposed_changes?: Json | null
          reason: string
          requested_by?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["request_status"]
          target_id: string
          target_table: string
        }
        Update: {
          created_at?: string
          id?: string
          proposed_changes?: Json | null
          reason?: string
          requested_by?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["request_status"]
          target_id?: string
          target_table?: string
        }
        Relationships: [
          {
            foreignKeyName: "correction_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "correction_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_log_locations: {
        Row: {
          daily_log_id: string
          id: string
          place_name: string
          seq: number
        }
        ComputedFields: never
        Insert: {
          daily_log_id: string
          id?: string
          place_name: string
          seq: number
        }
        Update: {
          daily_log_id?: string
          id?: string
          place_name?: string
          seq?: number
        }
        Relationships: [
          {
            foreignKeyName: "daily_log_locations_daily_log_id_fkey"
            columns: ["daily_log_id"]
            isOneToOne: false
            referencedRelation: "daily_logs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_log_locations_daily_log_id_fkey"
            columns: ["daily_log_id"]
            isOneToOne: false
            referencedRelation: "v_daily_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_logs: {
        Row: {
          created_at: string
          distance_km: number | null
          driver_id: string
          edit_reason: string | null
          end_km: number | null
          end_photo_path: string | null
          id: string
          log_date: string
          remarks: string | null
          start_km: number
          start_photo_path: string
          status: Database["public"]["Enums"]["record_status"]
          submitted_at: string | null
          updated_at: string
          vehicle_id: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          distance_km?: never
          driver_id: string
          edit_reason?: string | null
          end_km?: number | null
          end_photo_path?: string | null
          id?: string
          log_date: string
          remarks?: string | null
          start_km: number
          start_photo_path: string
          status?: Database["public"]["Enums"]["record_status"]
          submitted_at?: string | null
          updated_at?: string
          vehicle_id: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          distance_km?: never
          driver_id?: string
          edit_reason?: string | null
          end_km?: number | null
          end_photo_path?: string | null
          id?: string
          log_date?: string
          remarks?: string | null
          start_km?: number
          start_photo_path?: string
          status?: Database["public"]["Enums"]["record_status"]
          submitted_at?: string | null
          updated_at?: string
          vehicle_id?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "daily_logs_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_logs_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_logs_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          created_at: string
          doc_type: string
          id: string
          storage_path: string
          title: string
          uploaded_by: string
          valid_until: string | null
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          doc_type: string
          id?: string
          storage_path: string
          title: string
          uploaded_by?: string
          valid_until?: string | null
          vehicle_id: string
        }
        Update: {
          created_at?: string
          doc_type?: string
          id?: string
          storage_path?: string
          title?: string
          uploaded_by?: string
          valid_until?: string | null
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      fuel_advances: {
        Row: {
          acknowledged_at: string | null
          amount_inr: number
          created_at: string
          driver_id: string
          given_by: string
          given_on: string
          id: string
          mode: Database["public"]["Enums"]["money_mode"]
          notes: string | null
          updated_at: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          amount_inr: number
          created_at?: string
          driver_id: string
          given_by?: string
          given_on: string
          id?: string
          mode?: Database["public"]["Enums"]["money_mode"]
          notes?: string | null
          updated_at?: string
          vehicle_id: string
        }
        Update: {
          acknowledged_at?: string | null
          amount_inr?: number
          created_at?: string
          driver_id?: string
          given_by?: string
          given_on?: string
          id?: string
          mode?: Database["public"]["Enums"]["money_mode"]
          notes?: string | null
          updated_at?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fuel_advances_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuel_advances_given_by_fkey"
            columns: ["given_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuel_advances_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      fuel_records: {
        Row: {
          amount_inr: number
          created_at: string
          driver_id: string
          edit_reason: string | null
          filled_at: string
          id: string
          is_full_tank: boolean
          litres: number
          odometer_km: number
          payment_source: Database["public"]["Enums"]["payment_source"]
          previous_fill_missed: boolean
          price_per_litre: number
          pump_name: string | null
          receipt_photo_path: string
          remarks: string | null
          status: Database["public"]["Enums"]["record_status"]
          updated_at: string
          vehicle_id: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount_inr: number
          created_at?: string
          driver_id: string
          edit_reason?: string | null
          filled_at?: string
          id?: string
          is_full_tank?: boolean
          litres: number
          odometer_km: number
          payment_source?: Database["public"]["Enums"]["payment_source"]
          previous_fill_missed?: boolean
          price_per_litre: number
          pump_name?: string | null
          receipt_photo_path: string
          remarks?: string | null
          status?: Database["public"]["Enums"]["record_status"]
          updated_at?: string
          vehicle_id: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          amount_inr?: number
          created_at?: string
          driver_id?: string
          edit_reason?: string | null
          filled_at?: string
          id?: string
          is_full_tank?: boolean
          litres?: number
          odometer_km?: number
          payment_source?: Database["public"]["Enums"]["payment_source"]
          previous_fill_missed?: boolean
          price_per_litre?: number
          pump_name?: string | null
          receipt_photo_path?: string
          remarks?: string | null
          status?: Database["public"]["Enums"]["record_status"]
          updated_at?: string
          vehicle_id?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fuel_records_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuel_records_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuel_records_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          is_active: boolean
          phone: string | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name: string
          id: string
          is_active?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          is_active?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
      vehicle_drivers: {
        Row: {
          assigned_on: string
          driver_id: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_on?: string
          driver_id: string
          vehicle_id: string
        }
        Update: {
          assigned_on?: string
          driver_id?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_drivers_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_drivers_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicles: {
        Row: {
          created_at: string
          daily_km_alert: number
          fuel_type: Database["public"]["Enums"]["fuel_type"]
          id: string
          is_active: boolean
          make: string
          model: string
          name: string
          registration_no: string | null
          tank_capacity_l: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          daily_km_alert?: number
          fuel_type: Database["public"]["Enums"]["fuel_type"]
          id?: string
          is_active?: boolean
          make?: string
          model: string
          name?: string
          registration_no?: string | null
          tank_capacity_l?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          daily_km_alert?: number
          fuel_type?: Database["public"]["Enums"]["fuel_type"]
          id?: string
          is_active?: boolean
          make?: string
          model?: string
          name?: string
          registration_no?: string | null
          tank_capacity_l?: number | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      v_daily_logs: {
        Row: {
          created_at: string | null
          distance_km: number | null
          driver_id: string | null
          driver_name: string | null
          edit_reason: string | null
          end_km: number | null
          end_photo_path: string | null
          gap_from_previous_km: number | null
          id: string | null
          is_unusual_distance: boolean | null
          log_date: string | null
          places: string | null
          remarks: string | null
          start_km: number | null
          start_photo_path: string | null
          status: Database["public"]["Enums"]["record_status"] | null
          submitted_at: string | null
          updated_at: string | null
          vehicle_id: string | null
          vehicle_name: string | null
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "daily_logs_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_logs_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_logs_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      v_fuel_mileage: {
        Row: {
          amount_inr: number | null
          distance_km: number | null
          end_filled_at: string | null
          end_odometer_km: number | null
          fills_in_interval: number | null
          has_missed_fill: boolean | null
          interval_no: number | null
          km_per_litre: number | null
          litres: number | null
          month: string | null
          start_odometer_km: number | null
          vehicle_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "fuel_records_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      v_fuel_money: {
        Row: {
          closing_balance_inr: number | null
          driver_id: string | null
          given_inr: number | null
          month: string | null
          opening_balance_inr: number | null
          spent_inr: number | null
          vehicle_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_monthly_summary: {
        Row: {
          avg_daily_km: number | null
          avg_price_per_litre: number | null
          awaiting_verification: number | null
          closing_km: number | null
          fuel_fills: number | null
          fuel_spend_inr: number | null
          incomplete_days: number | null
          km_per_litre: number | null
          litres: number | null
          month: string | null
          opening_km: number | null
          operating_days: number | null
          total_km: number | null
          vehicle_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      can_view_all: { Args: Record<PropertyKey, never>; Returns: boolean }
      drives: { Args: { p_vehicle: string }; Returns: boolean }
      end_day: {
        Args: {
          p_end_km: number
          p_end_photo_path: string
          p_log_id: string
          p_places: string[]
          p_remarks?: string
        }
        Returns: undefined
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      my_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"]
      }
      today_ist: { Args: Record<PropertyKey, never>; Returns: string }
    }
    Enums: {
      app_role: "admin" | "driver" | "viewer"
      fuel_type: "diesel" | "petrol" | "cng" | "electric"
      money_mode: "cash" | "upi" | "bank" | "other"
      payment_source: "driver_cash" | "owner_direct"
      record_status:
        | "in_progress"
        | "submitted"
        | "verified"
        | "needs_correction"
      request_status: "pending" | "approved" | "rejected"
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
      app_role: ["admin", "driver", "viewer"],
      fuel_type: ["diesel", "petrol", "cng", "electric"],
      money_mode: ["cash", "upi", "bank", "other"],
      payment_source: ["driver_cash", "owner_direct"],
      record_status: [
        "in_progress",
        "submitted",
        "verified",
        "needs_correction",
      ],
      request_status: ["pending", "approved", "rejected"],
    },
  },
} as const
