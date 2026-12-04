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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ai_prompt_templates: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean | null
          max_tokens: number
          prompt_code: string
          system_prompt: string
          temperature: number
          template_name: string
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          max_tokens?: number
          prompt_code: string
          system_prompt: string
          temperature?: number
          template_name: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          max_tokens?: number
          prompt_code?: string
          system_prompt?: string
          temperature?: number
          template_name?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_prompt_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_prompt_templates_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_submission_errors: {
        Row: {
          correction_text: string
          created_at: string | null
          error_type: Database["public"]["Enums"]["ai_error_type"]
          explanation: string | null
          id: string
          line_number: number | null
          severity: Database["public"]["Enums"]["ai_error_severity"]
          student_text: string
          submission_id: string
        }
        Insert: {
          correction_text: string
          created_at?: string | null
          error_type: Database["public"]["Enums"]["ai_error_type"]
          explanation?: string | null
          id?: string
          line_number?: number | null
          severity: Database["public"]["Enums"]["ai_error_severity"]
          student_text: string
          submission_id: string
        }
        Update: {
          correction_text?: string
          created_at?: string | null
          error_type?: Database["public"]["Enums"]["ai_error_type"]
          explanation?: string | null
          id?: string
          line_number?: number | null
          severity?: Database["public"]["Enums"]["ai_error_severity"]
          student_text?: string
          submission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_submission_errors_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "homework_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string | null
          description: string
          entity_id: string | null
          entity_type: string
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          role: string
          user_agent: string | null
          user_id: string | null
          user_name_snapshot: string
        }
        Insert: {
          action: string
          created_at?: string | null
          description: string
          entity_id?: string | null
          entity_type: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          role: string
          user_agent?: string | null
          user_id?: string | null
          user_name_snapshot: string
        }
        Update: {
          action?: string
          created_at?: string | null
          description?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          role?: string
          user_agent?: string | null
          user_id?: string | null
          user_name_snapshot?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      auth_logs: {
        Row: {
          auth_action: string
          created_at: string | null
          device_type: string | null
          failure_reason: string | null
          id: string
          ip_address: string
          location: string | null
          phone_zalo: string
          role: string
          status: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          auth_action?: string
          created_at?: string | null
          device_type?: string | null
          failure_reason?: string | null
          id?: string
          ip_address: string
          location?: string | null
          phone_zalo: string
          role?: string
          status: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          auth_action?: string
          created_at?: string | null
          device_type?: string | null
          failure_reason?: string | null
          id?: string
          ip_address?: string
          location?: string | null
          phone_zalo?: string
          role?: string
          status?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "auth_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          class_name: string
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          id: string
          is_active: boolean
          is_deleted: boolean
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          class_name: string
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_active?: boolean
          is_deleted?: boolean
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          class_name?: string
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_active?: boolean
          is_deleted?: boolean
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_classes_created_by"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_classes_deleted_by"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_classes_updated_by"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      coin_transactions: {
        Row: {
          amount: number
          balance_after: number
          balance_before: number
          created_at: string | null
          created_by: string | null
          description: string
          id: string
          reference_id: string | null
          reference_type: string
          tx_type: string
          user_id: string
        }
        Insert: {
          amount: number
          balance_after: number
          balance_before: number
          created_at?: string | null
          created_by?: string | null
          description: string
          id?: string
          reference_id?: string | null
          reference_type: string
          tx_type: string
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          balance_before?: number
          created_at?: string | null
          created_by?: string | null
          description?: string
          id?: string
          reference_id?: string | null
          reference_type?: string
          tx_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coin_transactions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coin_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      homework_submissions: {
        Row: {
          ai_raw_response: Json | null
          ai_score: number | null
          ai_suggested_coins: number
          approval_status: Database["public"]["Enums"]["submission_approval_status"]
          attempt_number: number
          cancelled_at: string | null
          correct_count: number | null
          created_at: string | null
          final_coins: number | null
          final_score: number | null
          id: string
          is_late: boolean
          is_media_purged: boolean
          media_purged_at: string | null
          mission_id: string
          proof_image_urls: Json
          readable: boolean
          reviewed_at: string | null
          reviewed_by: string | null
          student_id: string
          student_note: string | null
          submission_type: Database["public"]["Enums"]["mission_submission_type"]
          teacher_feedback: string | null
          total_questions: number | null
          unreadable_reason: string | null
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          ai_raw_response?: Json | null
          ai_score?: number | null
          ai_suggested_coins?: number
          approval_status?: Database["public"]["Enums"]["submission_approval_status"]
          attempt_number?: number
          cancelled_at?: string | null
          correct_count?: number | null
          created_at?: string | null
          final_coins?: number | null
          final_score?: number | null
          id?: string
          is_late?: boolean
          is_media_purged?: boolean
          media_purged_at?: string | null
          mission_id: string
          proof_image_urls: Json
          readable?: boolean
          reviewed_at?: string | null
          reviewed_by?: string | null
          student_id: string
          student_note?: string | null
          submission_type: Database["public"]["Enums"]["mission_submission_type"]
          teacher_feedback?: string | null
          total_questions?: number | null
          unreadable_reason?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          ai_raw_response?: Json | null
          ai_score?: number | null
          ai_suggested_coins?: number
          approval_status?: Database["public"]["Enums"]["submission_approval_status"]
          attempt_number?: number
          cancelled_at?: string | null
          correct_count?: number | null
          created_at?: string | null
          final_coins?: number | null
          final_score?: number | null
          id?: string
          is_late?: boolean
          is_media_purged?: boolean
          media_purged_at?: string | null
          mission_id?: string
          proof_image_urls?: Json
          readable?: boolean
          reviewed_at?: string | null
          reviewed_by?: string | null
          student_id?: string
          student_note?: string | null
          submission_type?: Database["public"]["Enums"]["mission_submission_type"]
          teacher_feedback?: string | null
          total_questions?: number | null
          unreadable_reason?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "homework_submissions_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_submissions_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_submissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_submissions_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      mission_classes: {
        Row: {
          class_id: string
          mission_id: string
        }
        Insert: {
          class_id: string
          mission_id: string
        }
        Update: {
          class_id?: string
          mission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mission_classes_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mission_classes_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
        ]
      }
      missions: {
        Row: {
          ai_prompt_template_id: string | null
          allow_late_submission: boolean
          created_at: string | null
          created_by: string
          custom_ai_prompt: string | null
          deleted_at: string | null
          deleted_by: string | null
          description: string | null
          due_at: string
          enable_ai_grading: boolean
          grading_focus: Database["public"]["Enums"]["ai_error_type"][] | null
          id: string
          is_active: boolean | null
          is_deleted: boolean
          max_reward_coins: number
          min_reward_coins: number
          submission_type: Database["public"]["Enums"]["mission_submission_type"]
          title: string
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          ai_prompt_template_id?: string | null
          allow_late_submission?: boolean
          created_at?: string | null
          created_by: string
          custom_ai_prompt?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          due_at: string
          enable_ai_grading?: boolean
          grading_focus?: Database["public"]["Enums"]["ai_error_type"][] | null
          id?: string
          is_active?: boolean | null
          is_deleted?: boolean
          max_reward_coins: number
          min_reward_coins?: number
          submission_type?: Database["public"]["Enums"]["mission_submission_type"]
          title: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          ai_prompt_template_id?: string | null
          allow_late_submission?: boolean
          created_at?: string | null
          created_by?: string
          custom_ai_prompt?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          due_at?: string
          enable_ai_grading?: boolean
          grading_focus?: Database["public"]["Enums"]["ai_error_type"][] | null
          id?: string
          is_active?: boolean | null
          is_deleted?: boolean
          max_reward_coins?: number
          min_reward_coins?: number
          submission_type?: Database["public"]["Enums"]["mission_submission_type"]
          title?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "missions_ai_prompt_template_id_fkey"
            columns: ["ai_prompt_template_id"]
            isOneToOne: false
            referencedRelation: "ai_prompt_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "missions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "missions_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "missions_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_class_reports: {
        Row: {
          class_id: string
          email_sent_status: string
          excel_file_url: string
          generated_at: string | null
          id: string
          month: number
          sent_to_email: string
          teacher_id: string
          updated_at: string | null
          updated_by: string | null
          year: number
        }
        Insert: {
          class_id: string
          email_sent_status?: string
          excel_file_url: string
          generated_at?: string | null
          id?: string
          month: number
          sent_to_email: string
          teacher_id: string
          updated_at?: string | null
          updated_by?: string | null
          year: number
        }
        Update: {
          class_id?: string
          email_sent_status?: string
          excel_file_url?: string
          generated_at?: string | null
          id?: string
          month?: number
          sent_to_email?: string
          teacher_id?: string
          updated_at?: string | null
          updated_by?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "monthly_class_reports_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monthly_class_reports_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monthly_class_reports_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_exchange_requests: {
        Row: {
          amount_vnd: number
          choice_type: Database["public"]["Enums"]["monthly_exchange_choice"]
          coins_to_exchange: number
          created_at: string | null
          hold_tx_id: string | null
          id: string
          month: number
          processed_at: string | null
          processed_by: string | null
          rejection_reason: string | null
          shopee_note: string | null
          shopee_product_url: string | null
          status: Database["public"]["Enums"]["monthly_exchange_status"]
          student_id: string
          updated_at: string | null
          updated_by: string | null
          year: number
        }
        Insert: {
          amount_vnd?: number
          choice_type: Database["public"]["Enums"]["monthly_exchange_choice"]
          coins_to_exchange?: number
          created_at?: string | null
          hold_tx_id?: string | null
          id?: string
          month: number
          processed_at?: string | null
          processed_by?: string | null
          rejection_reason?: string | null
          shopee_note?: string | null
          shopee_product_url?: string | null
          status?: Database["public"]["Enums"]["monthly_exchange_status"]
          student_id: string
          updated_at?: string | null
          updated_by?: string | null
          year: number
        }
        Update: {
          amount_vnd?: number
          choice_type?: Database["public"]["Enums"]["monthly_exchange_choice"]
          coins_to_exchange?: number
          created_at?: string | null
          hold_tx_id?: string | null
          id?: string
          month?: number
          processed_at?: string | null
          processed_by?: string | null
          rejection_reason?: string | null
          shopee_note?: string | null
          shopee_product_url?: string | null
          status?: Database["public"]["Enums"]["monthly_exchange_status"]
          student_id?: string
          updated_at?: string | null
          updated_by?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_exchange_requests_hold_tx"
            columns: ["hold_tx_id"]
            isOneToOne: false
            referencedRelation: "coin_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monthly_exchange_requests_processed_by_fkey"
            columns: ["processed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monthly_exchange_requests_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monthly_exchange_requests_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_leaderboard: {
        Row: {
          bonus_progress_coins: number
          bonus_rank_coins: number
          class_id: string
          closed_at: string | null
          growth_percent: number | null
          id: string
          is_rewarded: boolean | null
          month: number
          monthly_earned_coins: number
          rank_coins: number | null
          rank_progress: number | null
          student_id: string
          updated_at: string | null
          updated_by: string | null
          year: number
        }
        Insert: {
          bonus_progress_coins?: number
          bonus_rank_coins?: number
          class_id: string
          closed_at?: string | null
          growth_percent?: number | null
          id?: string
          is_rewarded?: boolean | null
          month: number
          monthly_earned_coins?: number
          rank_coins?: number | null
          rank_progress?: number | null
          student_id: string
          updated_at?: string | null
          updated_by?: string | null
          year: number
        }
        Update: {
          bonus_progress_coins?: number
          bonus_rank_coins?: number
          class_id?: string
          closed_at?: string | null
          growth_percent?: number | null
          id?: string
          is_rewarded?: boolean | null
          month?: number
          monthly_earned_coins?: number
          rank_coins?: number | null
          rank_progress?: number | null
          student_id?: string
          updated_at?: string | null
          updated_by?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "monthly_leaderboard_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monthly_leaderboard_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monthly_leaderboard_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          content: string
          created_at: string | null
          created_by: string | null
          icon_type: string | null
          id: string
          is_read: boolean | null
          read_at: string | null
          reference_id: string | null
          reference_type: string | null
          title: string
          type: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string | null
          created_by?: string | null
          icon_type?: string | null
          id?: string
          is_read?: boolean | null
          read_at?: string | null
          reference_id?: string | null
          reference_type?: string | null
          title: string
          type: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          created_by?: string | null
          icon_type?: string | null
          id?: string
          is_read?: boolean | null
          read_at?: string | null
          reference_id?: string | null
          reference_type?: string | null
          title?: string
          type?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      student_missions: {
        Row: {
          assigned_at: string | null
          class_id: string
          completed_at: string | null
          id: string
          is_late: boolean
          mission_id: string
          status: Database["public"]["Enums"]["student_mission_status"]
          student_id: string
          submitted_at: string | null
        }
        Insert: {
          assigned_at?: string | null
          class_id: string
          completed_at?: string | null
          id?: string
          is_late?: boolean
          mission_id: string
          status?: Database["public"]["Enums"]["student_mission_status"]
          student_id: string
          submitted_at?: string | null
        }
        Update: {
          assigned_at?: string | null
          class_id?: string
          completed_at?: string | null
          id?: string
          is_late?: boolean
          mission_id?: string
          status?: Database["public"]["Enums"]["student_mission_status"]
          student_id?: string
          submitted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_missions_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_missions_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_missions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      system_settings: {
        Row: {
          description: string | null
          is_public: boolean
          key: string
          updated_at: string | null
          updated_by: string | null
          value: Json
        }
        Insert: {
          description?: string | null
          is_public?: boolean
          key: string
          updated_at?: string | null
          updated_by?: string | null
          value: Json
        }
        Update: {
          description?: string | null
          is_public?: boolean
          key?: string
          updated_at?: string | null
          updated_by?: string | null
          value?: Json
        }
        Relationships: [
          {
            foreignKeyName: "system_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_classes: {
        Row: {
          assigned_at: string | null
          class_id: string
          created_by: string | null
          id: string
          teacher_id: string
        }
        Insert: {
          assigned_at?: string | null
          class_id: string
          created_by?: string | null
          id?: string
          teacher_id: string
        }
        Update: {
          assigned_at?: string | null
          class_id?: string
          created_by?: string | null
          id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_classes_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_classes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_classes_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          avatar_url: string | null
          class_id: string | null
          created_at: string | null
          created_by: string | null
          current_coins: number
          deleted_at: string | null
          deleted_by: string | null
          email: string | null
          failed_login_attempts: number | null
          free_spins: number
          full_name: string
          has_completed_onboarding: boolean | null
          id: string
          is_active: boolean | null
          is_deleted: boolean
          last_login_at: string | null
          locked_until: string | null
          password: string | null
          phone_zalo: string | null
          pin_number: string | null
          role: string
          total_earned_coins: number
          unclaimed_gifts: number
          updated_at: string | null
          updated_by: string | null
          username: string | null
        }
        Insert: {
          avatar_url?: string | null
          class_id?: string | null
          created_at?: string | null
          created_by?: string | null
          current_coins?: number
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          failed_login_attempts?: number | null
          free_spins?: number
          full_name: string
          has_completed_onboarding?: boolean | null
          id?: string
          is_active?: boolean | null
          is_deleted?: boolean
          last_login_at?: string | null
          locked_until?: string | null
          password?: string | null
          phone_zalo?: string | null
          pin_number?: string | null
          role?: string
          total_earned_coins?: number
          unclaimed_gifts?: number
          updated_at?: string | null
          updated_by?: string | null
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          class_id?: string | null
          created_at?: string | null
          created_by?: string | null
          current_coins?: number
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          failed_login_attempts?: number | null
          free_spins?: number
          full_name?: string
          has_completed_onboarding?: boolean | null
          id?: string
          is_active?: boolean | null
          is_deleted?: boolean
          last_login_at?: string | null
          locked_until?: string | null
          password?: string | null
          phone_zalo?: string | null
          pin_number?: string | null
          role?: string
          total_earned_coins?: number
          unclaimed_gifts?: number
          updated_at?: string | null
          updated_by?: string | null
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "users_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "users_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "users_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "users_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      wheel_prizes: {
        Row: {
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          id: string
          is_active: boolean | null
          is_deleted: boolean
          is_locked: boolean | null
          label: string
          prize_type: string
          probability_weight: number
          reward_coins: number
          reward_free_spins: number
          short_label: string
          slot_order: number
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id: string
          is_active?: boolean | null
          is_deleted?: boolean
          is_locked?: boolean | null
          label: string
          prize_type: string
          probability_weight?: number
          reward_coins?: number
          reward_free_spins?: number
          short_label: string
          slot_order: number
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_active?: boolean | null
          is_deleted?: boolean
          is_locked?: boolean | null
          label?: string
          prize_type?: string
          probability_weight?: number
          reward_coins?: number
          reward_free_spins?: number
          short_label?: string
          slot_order?: number
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wheel_prizes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wheel_prizes_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wheel_prizes_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      wheel_spins: {
        Row: {
          created_at: string | null
          id: string
          is_free_spin: boolean | null
          prize_id: string
          prize_label_snapshot: string
          prize_short_label_snapshot: string | null
          prize_type_snapshot: string
          reward_coins: number
          reward_free_spins: number
          spin_cost: number
          student_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_free_spin?: boolean | null
          prize_id: string
          prize_label_snapshot: string
          prize_short_label_snapshot?: string | null
          prize_type_snapshot?: string
          reward_coins?: number
          reward_free_spins?: number
          spin_cost: number
          student_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_free_spin?: boolean | null
          prize_id?: string
          prize_label_snapshot?: string
          prize_short_label_snapshot?: string | null
          prize_type_snapshot?: string
          reward_coins?: number
          reward_free_spins?: number
          spin_cost?: number
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wheel_spins_prize_id_fkey"
            columns: ["prize_id"]
            isOneToOne: false
            referencedRelation: "wheel_prizes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wheel_spins_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      class_statistics: {
        Row: {
          class_id: string | null
          student_count: number | null
          total_coins: number | null
        }
        Relationships: [
          {
            foreignKeyName: "users_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      approve_homework_submission: {
        Args: {
          p_correct_count?: number
          p_final_coins: number
          p_final_score?: number
          p_reviewer_id: string
          p_submission_id: string
          p_teacher_feedback?: string
          p_total_questions?: number
        }
        Returns: Json
      }
      audit_user_coin_balance: {
        Args: { target_user_id: string }
        Returns: {
          current_coins: number
          discrepancy: number
          is_balanced: boolean
          ledger_sum: number
          user_id: string
        }[]
      }
      batch_approve_homework_submissions: {
        Args: {
          p_default_feedback?: string
          p_reviewer_id: string
          p_submission_ids: string[]
        }
        Returns: Json
      }
      cancel_homework_submission: {
        Args: { p_student_id: string; p_submission_id: string }
        Returns: Json
      }
      claim_wheel_gift_box: {
        Args: {
          p_amount_vnd: number
          p_month: number
          p_shopee_note: string
          p_shopee_product_url: string
          p_student_id: string
          p_year: number
        }
        Returns: Json
      }
      execute_wheel_spin: {
        Args: {
          p_allow_free_spin: boolean
          p_fee_description: string
          p_prize_description: string
          p_prize_id: string
          p_prize_label: string
          p_prize_short_label: string
          p_prize_type: string
          p_reward_coins: number
          p_reward_free_spins: number
          p_spin_cost: number
          p_student_id: string
        }
        Returns: Json
      }
      get_expired_submission_media: {
        Args: { retention_days?: number }
        Returns: {
          proof_image_urls: Json
          reviewed_at: string
          student_id: string
          submission_id: string
        }[]
      }
      get_submission_missions_overview: {
        Args: { p_class_ids?: string[]; p_expired_window_days?: number }
        Returns: {
          allow_late_submission: boolean
          approved_count: number
          description: string
          due_at: string
          exempt_count: number
          grading_focus: Database["public"]["Enums"]["ai_error_type"][]
          id: string
          is_expired: boolean
          max_reward_coins: number
          min_reward_coins: number
          pending_count: number
          rejected_count: number
          submission_type: Database["public"]["Enums"]["mission_submission_type"]
          submitted_count: number
          title: string
          total_students: number
        }[]
      }
      get_wheel_config_stats: { Args: never; Returns: Json }
      mark_submission_media_purged: {
        Args: { submission_ids: string[] }
        Returns: number
      }
      migrate_monthly_exchange_status: { Args: never; Returns: string }
      purge_expired_audit_logs: {
        Args: { retention_days?: number }
        Returns: number
      }
      purge_expired_auth_logs: {
        Args: { retention_days?: number }
        Returns: number
      }
      purge_expired_notifications: {
        Args: { retention_days?: number }
        Returns: number
      }
      reject_homework_submission: {
        Args: {
          p_reviewer_id: string
          p_submission_id: string
          p_teacher_feedback: string
        }
        Returns: Json
      }
      restore_class: { Args: { p_class_id: string }; Returns: boolean }
      restore_mission: { Args: { p_mission_id: string }; Returns: boolean }
      restore_user: { Args: { p_target_user_id: string }; Returns: boolean }
      safe_delete_class: {
        Args: { p_class_id: string; p_requesting_user_id: string }
        Returns: string
      }
      safe_delete_mission: {
        Args: { p_mission_id: string; p_requesting_user_id: string }
        Returns: string
      }
      safe_delete_user: {
        Args: { p_requesting_user_id: string; p_target_user_id: string }
        Returns: string
      }
      submit_reward_exchange: {
        Args: {
          p_amount_vnd: number
          p_choice_type: Database["public"]["Enums"]["monthly_exchange_choice"]
          p_coins_to_exchange: number
          p_month: number
          p_shopee_note: string
          p_shopee_product_url: string
          p_student_id: string
          p_tx_description: string
          p_year: number
        }
        Returns: Json
      }
      temp_drop_missions_icon_type: { Args: never; Returns: undefined }
    }
    Enums: {
      ai_error_severity: "minor" | "major"
      ai_error_type:
        | "spelling"
        | "grammar"
        | "vocab"
        | "punctuation"
        | "content"
      mission_submission_type: "platform_proof" | "subjective_writing"
      monthly_exchange_choice: "cash" | "gift" | "spin_gift"
      monthly_exchange_status:
        | "pending"
        | "completed"
        | "rejected"
        | "cancelled"
      student_mission_status:
        | "assigned"
        | "submitted"
        | "approved"
        | "rejected"
        | "exempt"
      submission_approval_status:
        | "pending_approval"
        | "approved"
        | "rejected"
        | "cancelled"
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
      ai_error_severity: ["minor", "major"],
      ai_error_type: ["spelling", "grammar", "vocab", "punctuation", "content"],
      mission_submission_type: ["platform_proof", "subjective_writing"],
      monthly_exchange_choice: ["cash", "gift", "spin_gift"],
      monthly_exchange_status: [
        "pending",
        "completed",
        "rejected",
        "cancelled",
      ],
      student_mission_status: [
        "assigned",
        "submitted",
        "approved",
        "rejected",
        "exempt",
      ],
      submission_approval_status: [
        "pending_approval",
        "approved",
        "rejected",
        "cancelled",
      ],
    },
  },
} as const
