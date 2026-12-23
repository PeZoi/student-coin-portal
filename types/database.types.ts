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
      ai_grading_logs: {
        Row: {
          ai_score: number | null
          attempt: number
          auto_approved: boolean
          completion_tokens: number | null
          correct_count: number | null
          created_at: string
          duration_ms: number
          error_message: string | null
          errors_count: number
          http_status: number | null
          id: string
          image_count: number
          is_payload_purged: boolean
          max_tokens: number | null
          mission_id: string | null
          mission_title_snapshot: string | null
          model_name: string
          parsed_response: Json | null
          prompt_sent: string
          prompt_template_id: string | null
          prompt_tokens: number | null
          proof_image_urls: NonNullable<Json>
          raw_response_text: string | null
          readable: boolean | null
          status: string
          student_id: string | null
          student_name_snapshot: string | null
          submission_id: string | null
          submission_type: Database["public"]["Enums"]["mission_submission_type"]
          temperature: number | null
          template_name_snapshot: string | null
          thinking_mode: string
          total_questions: number | null
          total_tokens: number | null
          trigger_source: string
          triggered_by: string | null
        }
        ComputedFields: never
        Insert: {
          ai_score?: number | null
          attempt?: number
          auto_approved?: boolean
          completion_tokens?: number | null
          correct_count?: number | null
          created_at?: string
          duration_ms?: number
          error_message?: string | null
          errors_count?: number
          http_status?: number | null
          id?: string
          image_count?: number
          is_payload_purged?: boolean
          max_tokens?: number | null
          mission_id?: string | null
          mission_title_snapshot?: string | null
          model_name: string
          parsed_response?: Json | null
          prompt_sent: string
          prompt_template_id?: string | null
          prompt_tokens?: number | null
          proof_image_urls?: NonNullable<Json>
          raw_response_text?: string | null
          readable?: boolean | null
          status: string
          student_id?: string | null
          student_name_snapshot?: string | null
          submission_id?: string | null
          submission_type: Database["public"]["Enums"]["mission_submission_type"]
          temperature?: number | null
          template_name_snapshot?: string | null
          thinking_mode?: string
          total_questions?: number | null
          total_tokens?: number | null
          trigger_source?: string
          triggered_by?: string | null
        }
        Update: {
          ai_score?: number | null
          attempt?: number
          auto_approved?: boolean
          completion_tokens?: number | null
          correct_count?: number | null
          created_at?: string
          duration_ms?: number
          error_message?: string | null
          errors_count?: number
          http_status?: number | null
          id?: string
          image_count?: number
          is_payload_purged?: boolean
          max_tokens?: number | null
          mission_id?: string | null
          mission_title_snapshot?: string | null
          model_name?: string
          parsed_response?: Json | null
          prompt_sent?: string
          prompt_template_id?: string | null
          prompt_tokens?: number | null
          proof_image_urls?: NonNullable<Json>
          raw_response_text?: string | null
          readable?: boolean | null
          status?: string
          student_id?: string | null
          student_name_snapshot?: string | null
          submission_id?: string | null
          submission_type?: Database["public"]["Enums"]["mission_submission_type"]
          temperature?: number | null
          template_name_snapshot?: string | null
          thinking_mode?: string
          total_questions?: number | null
          total_tokens?: number | null
          trigger_source?: string
          triggered_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_grading_logs_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_grading_logs_prompt_template_id_fkey"
            columns: ["prompt_template_id"]
            isOneToOne: false
            referencedRelation: "ai_prompt_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_grading_logs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_grading_logs_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "homework_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_grading_logs_triggered_by_fkey"
            columns: ["triggered_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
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
        ComputedFields: never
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
          dismissed_at: string | null
          dismissed_by: string | null
          error_type: Database["public"]["Enums"]["ai_error_type"]
          explanation: string | null
          id: string
          is_dismissed: boolean
          line_number: number | null
          severity: Database["public"]["Enums"]["ai_error_severity"]
          student_text: string
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          correction_text: string
          created_at?: string | null
          dismissed_at?: string | null
          dismissed_by?: string | null
          error_type: Database["public"]["Enums"]["ai_error_type"]
          explanation?: string | null
          id?: string
          is_dismissed?: boolean
          line_number?: number | null
          severity: Database["public"]["Enums"]["ai_error_severity"]
          student_text: string
          submission_id: string
        }
        Update: {
          correction_text?: string
          created_at?: string | null
          dismissed_at?: string | null
          dismissed_by?: string | null
          error_type?: Database["public"]["Enums"]["ai_error_type"]
          explanation?: string | null
          id?: string
          is_dismissed?: boolean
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      cron_execution_logs: {
        Row: {
          affected_count: number
          created_at: string
          details: NonNullable<Json>
          duration_ms: number
          error_message: string | null
          failed_count: number
          id: string
          job_name: string
          status: string
          summary: string
          trigger_type: string
          triggered_by: string | null
        }
        ComputedFields: never
        Insert: {
          affected_count?: number
          created_at?: string
          details?: NonNullable<Json>
          duration_ms?: number
          error_message?: string | null
          failed_count?: number
          id?: string
          job_name: string
          status: string
          summary: string
          trigger_type?: string
          triggered_by?: string | null
        }
        Update: {
          affected_count?: number
          created_at?: string
          details?: NonNullable<Json>
          duration_ms?: number
          error_message?: string | null
          failed_count?: number
          id?: string
          job_name?: string
          status?: string
          summary?: string
          trigger_type?: string
          triggered_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cron_execution_logs_triggered_by_fkey"
            columns: ["triggered_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      homework_submissions: {
        Row: {
          ai_graded_at: string | null
          ai_grading_error: string | null
          ai_grading_status: string
          ai_model_used: string | null
          ai_raw_response: Json | null
          ai_retry_count: number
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
          proof_image_urls: NonNullable<Json>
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
        ComputedFields: never
        Insert: {
          ai_graded_at?: string | null
          ai_grading_error?: string | null
          ai_grading_status?: string
          ai_model_used?: string | null
          ai_raw_response?: Json | null
          ai_retry_count?: number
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
          proof_image_urls: NonNullable<Json>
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
          ai_graded_at?: string | null
          ai_grading_error?: string | null
          ai_grading_status?: string
          ai_model_used?: string | null
          ai_raw_response?: Json | null
          ai_retry_count?: number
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
          proof_image_urls?: NonNullable<Json>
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
        ComputedFields: never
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
          auto_approve_enabled: boolean
          auto_approve_min_score: number
          auto_approve_operator: string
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
        ComputedFields: never
        Insert: {
          ai_prompt_template_id?: string | null
          allow_late_submission?: boolean
          auto_approve_enabled?: boolean
          auto_approve_min_score?: number
          auto_approve_operator?: string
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
          auto_approve_enabled?: boolean
          auto_approve_min_score?: number
          auto_approve_operator?: string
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
        ComputedFields: never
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
          completed_missions_count: number
          delta_coins: number
          id: string
          is_rewarded: boolean | null
          month: number
          monthly_earned_coins: number
          prev_month_coins: number
          prev_month_rank: number | null
          progress_group: string | null
          rank_coins: number | null
          rank_progress: number | null
          student_id: string
          total_missions_count: number
          updated_at: string | null
          updated_by: string | null
          year: number
        }
        ComputedFields: never
        Insert: {
          bonus_progress_coins?: number
          bonus_rank_coins?: number
          class_id: string
          closed_at?: string | null
          completed_missions_count?: number
          delta_coins?: number
          id?: string
          is_rewarded?: boolean | null
          month: number
          monthly_earned_coins?: number
          prev_month_coins?: number
          prev_month_rank?: number | null
          progress_group?: string | null
          rank_coins?: number | null
          rank_progress?: number | null
          student_id: string
          total_missions_count?: number
          updated_at?: string | null
          updated_by?: string | null
          year: number
        }
        Update: {
          bonus_progress_coins?: number
          bonus_rank_coins?: number
          class_id?: string
          closed_at?: string | null
          completed_missions_count?: number
          delta_coins?: number
          id?: string
          is_rewarded?: boolean | null
          month?: number
          monthly_earned_coins?: number
          prev_month_coins?: number
          prev_month_rank?: number | null
          progress_group?: string | null
          rank_coins?: number | null
          rank_progress?: number | null
          student_id?: string
          total_missions_count?: number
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
          metadata: NonNullable<Json>
          read_at: string | null
          reference_id: string | null
          reference_type: string | null
          title: string
          type: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string | null
          created_by?: string | null
          icon_type?: string | null
          id?: string
          is_read?: boolean | null
          metadata?: NonNullable<Json>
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
          metadata?: NonNullable<Json>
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
      pet_evolutions: {
        Row: {
          id: string
          name: string
          pet_id: string
          sprite_id: number
          stage: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
          pet_id: string
          sprite_id: number
          stage: number
        }
        Update: {
          id?: string
          name?: string
          pet_id?: string
          sprite_id?: number
          stage?: number
        }
        Relationships: [
          {
            foreignKeyName: "pet_evolutions_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_exp_logs: {
        Row: {
          created_at: string
          exp_amount: number
          id: string
          source_ref_id: string | null
          source_type: string
          stage_after: number
          stage_before: number
          student_id: string
          student_pet_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exp_amount: number
          id?: string
          source_ref_id?: string | null
          source_type: string
          stage_after: number
          stage_before: number
          student_id: string
          student_pet_id: string
        }
        Update: {
          created_at?: string
          exp_amount?: number
          id?: string
          source_ref_id?: string | null
          source_type?: string
          stage_after?: number
          stage_before?: number
          student_id?: string
          student_pet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_exp_logs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exp_logs_student_pet_id_fkey"
            columns: ["student_pet_id"]
            isOneToOne: false
            referencedRelation: "student_pets"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_foods: {
        Row: {
          code: string
          color_theme: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          description: string
          exp_gain: number
          filename: string
          id: string
          is_active: boolean
          is_deleted: boolean
          name: string
          price_coins: number
          sales_count: number
          size: string
          sort_order: number
          total_revenue_coins: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          color_theme?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string
          exp_gain: number
          filename: string
          id?: string
          is_active?: boolean
          is_deleted?: boolean
          name: string
          price_coins: number
          sales_count?: number
          size: string
          sort_order?: number
          total_revenue_coins?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          code?: string
          color_theme?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string
          exp_gain?: number
          filename?: string
          id?: string
          is_active?: boolean
          is_deleted?: boolean
          name?: string
          price_coins?: number
          sales_count?: number
          size?: string
          sort_order?: number
          total_revenue_coins?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pet_foods_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_foods_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_foods_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_level_configs: {
        Row: {
          evolution_stages: number
          level: number
          note: string
          required_coins: number
          required_exp: number
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          evolution_stages: number
          level: number
          note?: string
          required_coins?: number
          required_exp: number
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          evolution_stages?: number
          level?: number
          note?: string
          required_coins?: number
          required_exp?: number
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pet_level_configs_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_shop_orders: {
        Row: {
          food_id: string | null
          id: string
          item_name_snapshot: string
          item_type: string
          pet_id: string | null
          purchased_at: string
          quantity: number
          student_id: string
          total_coins: number
          unit_price_coins: number
        }
        ComputedFields: never
        Insert: {
          food_id?: string | null
          id?: string
          item_name_snapshot: string
          item_type: string
          pet_id?: string | null
          purchased_at?: string
          quantity?: number
          student_id: string
          total_coins: number
          unit_price_coins: number
        }
        Update: {
          food_id?: string | null
          id?: string
          item_name_snapshot?: string
          item_type?: string
          pet_id?: string | null
          purchased_at?: string
          quantity?: number
          student_id?: string
          total_coins?: number
          unit_price_coins?: number
        }
        Relationships: [
          {
            foreignKeyName: "pet_shop_orders_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "pet_foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_shop_orders_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_shop_orders_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      pets: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          element: string
          evolution_stages: number
          id: string
          is_active: boolean
          is_deleted: boolean
          name: string
          owners_count: number
          price_coins: number
          sort_order: number
          total_revenue_coins: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          element?: string
          evolution_stages: number
          id?: string
          is_active?: boolean
          is_deleted?: boolean
          name: string
          owners_count?: number
          price_coins: number
          sort_order?: number
          total_revenue_coins?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          element?: string
          evolution_stages?: number
          id?: string
          is_active?: boolean
          is_deleted?: boolean
          name?: string
          owners_count?: number
          price_coins?: number
          sort_order?: number
          total_revenue_coins?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pets_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pets_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      report_email_configs: {
        Row: {
          class_ids: string[]
          created_at: string
          created_by: string | null
          days_of_month: number[]
          days_of_week: number[]
          emails: string[]
          enabled: boolean
          failed_slot: string | null
          frequency: string
          id: string
          include_last_day_of_month: boolean
          last_dispatched_slot: string | null
          last_error: string | null
          last_sent_at: string | null
          report_name: string
          retry_count: number
          section: string
          send_hour: number
          send_minute: number
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_ids?: string[]
          created_at?: string
          created_by?: string | null
          days_of_month?: number[]
          days_of_week?: number[]
          emails?: string[]
          enabled?: boolean
          failed_slot?: string | null
          frequency: string
          id?: string
          include_last_day_of_month?: boolean
          last_dispatched_slot?: string | null
          last_error?: string | null
          last_sent_at?: string | null
          report_name: string
          retry_count?: number
          section: string
          send_hour: number
          send_minute: number
          timezone?: string
          updated_at?: string
        }
        Update: {
          class_ids?: string[]
          created_at?: string
          created_by?: string | null
          days_of_month?: number[]
          days_of_week?: number[]
          emails?: string[]
          enabled?: boolean
          failed_slot?: string | null
          frequency?: string
          id?: string
          include_last_day_of_month?: boolean
          last_dispatched_slot?: string | null
          last_error?: string | null
          last_sent_at?: string | null
          report_name?: string
          retry_count?: number
          section?: string
          send_hour?: number
          send_minute?: number
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_email_configs_created_by_fkey"
            columns: ["created_by"]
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
        ComputedFields: never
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
      student_pet_foods: {
        Row: {
          food_id: string
          quantity: number
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          food_id: string
          quantity?: number
          student_id: string
          updated_at?: string
        }
        Update: {
          food_id?: string
          quantity?: number
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_pet_foods_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "pet_foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_pet_foods_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      student_pets: {
        Row: {
          acquired_at: string
          current_stage: number
          id: string
          is_active: boolean
          last_seen_stage: number
          pet_id: string
          student_id: string
          total_exp: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acquired_at?: string
          current_stage?: number
          id?: string
          is_active?: boolean
          last_seen_stage?: number
          pet_id: string
          student_id: string
          total_exp?: number
          updated_at?: string
        }
        Update: {
          acquired_at?: string
          current_stage?: number
          id?: string
          is_active?: boolean
          last_seen_stage?: number
          pet_id?: string
          student_id?: string
          total_exp?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_pets_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_pets_student_id_fkey"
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
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          is_public?: boolean
          key: string
          updated_at?: string | null
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          is_public?: boolean
          key?: string
          updated_at?: string | null
          updated_by?: string | null
          value?: NonNullable<Json>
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
        ComputedFields: never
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
          has_claimed_starter_pet: boolean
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
        ComputedFields: never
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
          has_claimed_starter_pet?: boolean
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
          has_claimed_starter_pet?: boolean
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
        ComputedFields: never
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
        ComputedFields: never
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
      [_ in never]: never
    }
    Functions: {
      acknowledge_pet_evolution: {
        Args: { p_student_id: string; p_student_pet_id: string }
        Returns: Json
      }
      adjust_student_coins_atomic: {
        Args: {
          p_actor_id: string
          p_allowed_class_ids?: string[]
          p_amount?: number
          p_reason?: string
          p_spins_change?: number
          p_student_ids: string[]
          p_tx_description?: string
          p_tx_type?: string
          p_type?: string
        }
        Returns: Json
      }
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
      approve_teacher_reward_requests: {
        Args: {
          p_actor_id: string
          p_allowed_class_ids?: string[]
          p_request_ids: string[]
        }
        Returns: Json
      }
      assign_class_teachers_atomic: {
        Args: {
          p_actor_id: string
          p_class_id: string
          p_teacher_ids: string[]
        }
        Returns: Json
      }
      assign_teacher_classes_atomic: {
        Args: {
          p_actor_id: string
          p_class_ids: string[]
          p_teacher_id: string
        }
        Returns: Json
      }
      batch_approve_homework_submissions: {
        Args: {
          p_default_feedback?: string
          p_min_score?: number
          p_reviewer_id: string
          p_submission_ids: string[]
        }
        Returns: Json
      }
      batch_manage_classes_action: {
        Args: {
          p_action: string
          p_actor_id: string
          p_actor_role: string
          p_class_ids: string[]
        }
        Returns: Json
      }
      batch_manage_students_action: {
        Args: {
          p_action: string
          p_actor_id?: string
          p_actor_role?: string
          p_student_ids: string[]
        }
        Returns: Json
      }
      batch_manage_teachers_action: {
        Args: {
          p_action: string
          p_actor_id: string
          p_actor_role: string
          p_teacher_ids: string[]
        }
        Returns: Json
      }
      buy_pet: {
        Args: { p_pet_id: string; p_student_id: string }
        Returns: Json
      }
      buy_pet_food: {
        Args: { p_food_id: string; p_quantity?: number; p_student_id: string }
        Returns: Json
      }
      cancel_homework_submission: {
        Args: { p_student_id: string; p_submission_id: string }
        Returns: Json
      }
      change_students_class_atomic: {
        Args: {
          p_actor_id?: string
          p_new_class_id?: string
          p_reset_progress?: boolean
          p_student_ids: string[]
        }
        Returns: Json
      }
      claim_starter_pet_gacha: { Args: { p_student_id: string }; Returns: Json }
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
      close_monthly_leaderboard_class: {
        Args: {
          p_actor_id?: string
          p_class_id: string
          p_month: number
          p_rows?: Json
          p_year: number
        }
        Returns: Json
      }
      compute_pet_stage_for_exp: {
        Args: {
          p_current_stage?: number
          p_evolution_stages: number
          p_total_exp: number
        }
        Returns: number
      }
      deploy_student_pet: {
        Args: { p_pet_id: string; p_student_id: string }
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
      feed_student_pet: {
        Args: { p_food_id: string; p_pet_id: string; p_student_id: string }
        Returns: Json
      }
      get_admin_ai_logs_stats: { Args: { p_since?: string }; Returns: Json }
      get_admin_dashboard_summary: {
        Args: { p_max_failed_attempts?: number }
        Returns: Json
      }
      get_available_classes_with_counts: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_available_leaderboard_periods: {
        Args: { p_class_ids?: string[] }
        Returns: Json
      }
      get_available_teachers_for_classes: {
        Args: Record<PropertyKey, never>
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
      get_live_monthly_leaderboard_raw: {
        Args: {
          p_class_ids?: string[]
          p_curr_end: string
          p_curr_start: string
          p_prev_start: string
        }
        Returns: Json
      }
      get_manage_classes_list: {
        Args: { p_include_deleted?: boolean }
        Returns: Json
      }
      get_manage_students_list: {
        Args: { p_include_deleted?: boolean }
        Returns: Json
      }
      get_manage_teachers_list: {
        Args: { p_include_deleted?: boolean }
        Returns: Json
      }
      get_mission_student_progress: {
        Args: { p_class_ids?: string[]; p_mission_id: string }
        Returns: Json
      }
      get_mission_submission_detail: {
        Args: {
          p_class_ids?: string[]
          p_is_teacher?: boolean
          p_mission_id: string
        }
        Returns: Json
      }
      get_pet_management_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_pet_shop_orders_paginated: {
        Args: {
          p_class_id?: string
          p_item_type?: string
          p_page?: number
          p_page_size?: number
          p_search?: string
        }
        Returns: Json
      }
      get_report_pending_rewards: {
        Args: { p_class_ids: string[] }
        Returns: {
          amount_vnd: number
          choice_type: string
          class_id: string
          class_name: string
          coins_to_exchange: number
          created_at: string
          request_id: string
          shopee_note: string
          shopee_product_url: string
          student_name: string
        }[]
      }
      get_report_submissions_summary: {
        Args: { p_class_ids: string[]; p_grace_cutoff: string }
        Returns: {
          assigned_count: number
          class_id: string
          class_name: string
          due_at: string
          mission_id: string
          mission_title: string
          pending_review_count: number
          submitted_count: number
          unsubmitted_count: number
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
      get_teacher_dashboard_summary: {
        Args: {
          p_attention_students_limit?: number
          p_class_ids?: string[]
          p_expired_window_days?: number
          p_pending_rewards_limit?: number
          p_recent_submissions_limit?: number
          p_top_students_limit?: number
        }
        Returns: Json
      }
      get_teacher_missions_list: {
        Args: {
          p_class_ids?: string[]
          p_grace_days?: number
          p_include_deleted?: boolean
          p_search?: string
          p_status?: string
        }
        Returns: Json
      }
      get_teacher_reward_requests: {
        Args: {
          p_choice_type?: string
          p_class_ids?: string[]
          p_limit?: number
          p_month?: number
          p_search?: string
          p_status?: string
          p_year?: number
        }
        Returns: Json
      }
      get_teacher_student_roster: {
        Args: { p_class_id: string; p_search?: string }
        Returns: Json
      }
      get_unclosed_active_class_ids: {
        Args: { p_month: number; p_year: number }
        Returns: string[]
      }
      get_wheel_config_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      mark_submission_media_purged: {
        Args: { submission_ids: string[] }
        Returns: number
      }
      purge_expired_ai_grading_log_payloads: {
        Args: { retention_days?: number }
        Returns: number
      }
      purge_expired_audit_logs: {
        Args: { retention_days?: number }
        Returns: number
      }
      purge_expired_auth_logs: {
        Args: { retention_days?: number }
        Returns: number
      }
      purge_expired_cron_execution_logs: {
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
      reject_teacher_reward_request: {
        Args: {
          p_actor_id: string
          p_allowed_class_ids?: string[]
          p_reason?: string
          p_request_id: string
        }
        Returns: Json
      }
      restore_mission: {
        Args: { p_actor_id?: string; p_mission_id: string }
        Returns: boolean
      }
      safe_delete_mission: {
        Args: { p_mission_id: string; p_requesting_user_id: string }
        Returns: string
      }
      safe_delete_pet: {
        Args: { p_actor_id: string; p_pet_id: string }
        Returns: Json
      }
      safe_delete_pet_food: {
        Args: { p_actor_id: string; p_food_id: string }
        Returns: Json
      }
      save_wheel_prizes_atomic: {
        Args: { p_actor_id: string; p_slots: Json }
        Returns: Json
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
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
      toggle_ai_submission_error_dismiss: {
        Args: {
          p_actor_id: string
          p_error_id: string
          p_is_dismissed: boolean
          p_major_penalty?: number
          p_minor_penalty?: number
          p_submission_id: string
        }
        Returns: Json
      }
      update_pet_level_config_and_setting: {
        Args: { p_actor_id: string; p_configs: Json; p_pet_setting: Json }
        Returns: Json
      }
      upsert_pet_with_evolutions: {
        Args: {
          p_actor_id: string
          p_code: string
          p_element: string
          p_evolution_stages: number
          p_evolutions: Json
          p_is_active: boolean
          p_name: string
          p_pet_id: string
          p_price_coins: number
          p_sort_order: number
        }
        Returns: Json
      }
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
