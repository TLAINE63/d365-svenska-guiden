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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      advisory_case_links: {
        Row: {
          case_a: string
          case_b: string
          created_at: string
          id: string
          note: string | null
        }
        ComputedFields: never
        Insert: {
          case_a: string
          case_b: string
          created_at?: string
          id?: string
          note?: string | null
        }
        Update: {
          case_a?: string
          case_b?: string
          created_at?: string
          id?: string
          note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "advisory_case_links_case_a_fkey"
            columns: ["case_a"]
            isOneToOne: false
            referencedRelation: "advisory_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "advisory_case_links_case_b_fkey"
            columns: ["case_b"]
            isOneToOne: false
            referencedRelation: "advisory_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      advisory_cases: {
        Row: {
          budget: string | null
          company: string | null
          contact_name: string | null
          created_at: string
          email: string | null
          id: string
          intake: Json | null
          journey_context: Json | null
          journey_selection: NonNullable<Json>
          need_summary: string | null
          next_step: string | null
          notes: string | null
          origin_cta: string | null
          origin_placement: string | null
          phone: string | null
          status: string
          timeline: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          budget?: string | null
          company?: string | null
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          intake?: Json | null
          journey_context?: Json | null
          journey_selection?: NonNullable<Json>
          need_summary?: string | null
          next_step?: string | null
          notes?: string | null
          origin_cta?: string | null
          origin_placement?: string | null
          phone?: string | null
          status?: string
          timeline?: string | null
          updated_at?: string
        }
        Update: {
          budget?: string | null
          company?: string | null
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          intake?: Json | null
          journey_context?: Json | null
          journey_selection?: NonNullable<Json>
          need_summary?: string | null
          next_step?: string | null
          notes?: string | null
          origin_cta?: string | null
          origin_placement?: string | null
          phone?: string | null
          status?: string
          timeline?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ai_citation_checks: {
        Row: {
          check_month: string
          created_at: string
          engine: string
          id: string
          mentioned: boolean
          notes: string | null
          position_note: string | null
          query_text: string
          source_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          check_month: string
          created_at?: string
          engine: string
          id?: string
          mentioned?: boolean
          notes?: string | null
          position_note?: string | null
          query_text: string
          source_url?: string | null
          updated_at?: string
        }
        Update: {
          check_month?: string
          created_at?: string
          engine?: string
          id?: string
          mentioned?: boolean
          notes?: string | null
          position_note?: string | null
          query_text?: string
          source_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ai_usage_log: {
        Row: {
          created_at: string
          endpoint: string
          id: string
          ip_hash: string
          usage_day: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          endpoint: string
          id?: string
          ip_hash: string
          usage_day?: string
        }
        Update: {
          created_at?: string
          endpoint?: string
          id?: string
          ip_hash?: string
          usage_day?: string
        }
        Relationships: []
      }
      assessments: {
        Row: {
          background: NonNullable<Json>
          company: string
          consent: boolean
          contact_email: string
          contact_name: string
          created_at: string
          dimension_scores: NonNullable<Json>
          followup_preference: string | null
          free_text: string | null
          id: string
          meta: NonNullable<Json>
          responses: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          background?: NonNullable<Json>
          company: string
          consent?: boolean
          contact_email: string
          contact_name: string
          created_at?: string
          dimension_scores?: NonNullable<Json>
          followup_preference?: string | null
          free_text?: string | null
          id?: string
          meta?: NonNullable<Json>
          responses?: NonNullable<Json>
        }
        Update: {
          background?: NonNullable<Json>
          company?: string
          consent?: boolean
          contact_email?: string
          contact_name?: string
          created_at?: string
          dimension_scores?: NonNullable<Json>
          followup_preference?: string | null
          free_text?: string | null
          id?: string
          meta?: NonNullable<Json>
          responses?: NonNullable<Json>
        }
        Relationships: []
      }
      assignment_profile_evidence: {
        Row: {
          created_at: string
          evidence_type: string
          id: string
          is_public: boolean
          profile_id: string
          title: string
          updated_at: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evidence_type: string
          id?: string
          is_public?: boolean
          profile_id: string
          title: string
          updated_at?: string
          url?: string | null
        }
        Update: {
          created_at?: string
          evidence_type?: string
          id?: string
          is_public?: boolean
          profile_id?: string
          title?: string
          updated_at?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assignment_profile_evidence_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "assignment_profiles_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_profile_evidence_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "partner_assignment_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bc_attribute_options: {
        Row: {
          attribute_type: string
          is_active: boolean
          label: string
          sort_order: number
          value_key: string
        }
        ComputedFields: never
        Insert: {
          attribute_type: string
          is_active?: boolean
          label: string
          sort_order?: number
          value_key: string
        }
        Update: {
          attribute_type?: string
          is_active?: boolean
          label?: string
          sort_order?: number
          value_key?: string
        }
        Relationships: []
      }
      bmi_submissions: {
        Row: {
          answers: NonNullable<Json>
          b0: string
          b1: string | null
          b2: string | null
          b3: string | null
          b4: NonNullable<Json>
          b5: number
          created_at: string
          id: string
          level: string
          phase: string
          section_scores: NonNullable<Json>
          total: number
          version: number
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          b0: string
          b1?: string | null
          b2?: string | null
          b3?: string | null
          b4?: NonNullable<Json>
          b5: number
          created_at?: string
          id?: string
          level: string
          phase: string
          section_scores: NonNullable<Json>
          total: number
          version?: number
        }
        Update: {
          answers?: NonNullable<Json>
          b0?: string
          b1?: string | null
          b2?: string | null
          b3?: string | null
          b4?: NonNullable<Json>
          b5?: number
          created_at?: string
          id?: string
          level?: string
          phase?: string
          section_scores?: NonNullable<Json>
          total?: number
          version?: number
        }
        Relationships: []
      }
      buyer_events: {
        Row: {
          created_at: string
          event_type: string
          existing_customer_context: boolean
          id: string
          is_internal: boolean
          product_tags: string[]
          session_id: string
          stage: string | null
          step: string
          tool: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          existing_customer_context?: boolean
          id?: string
          is_internal?: boolean
          product_tags?: string[]
          session_id: string
          stage?: string | null
          step?: string
          tool?: string
        }
        Update: {
          created_at?: string
          event_type?: string
          existing_customer_context?: boolean
          id?: string
          is_internal?: boolean
          product_tags?: string[]
          session_id?: string
          stage?: string | null
          step?: string
          tool?: string
        }
        Relationships: []
      }
      buyer_profiles: {
        Row: {
          assessment: NonNullable<Json>
          buyer_id: string
          company: NonNullable<Json>
          contact_center: NonNullable<Json>
          created_at: string
          crm: NonNullable<Json>
          current_erp: NonNullable<Json>
          fscm: NonNullable<Json>
          id: string
          integrations: NonNullable<Json>
          owner_token_hash: string | null
          project: NonNullable<Json>
          scope: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assessment?: NonNullable<Json>
          buyer_id: string
          company?: NonNullable<Json>
          contact_center?: NonNullable<Json>
          created_at?: string
          crm?: NonNullable<Json>
          current_erp?: NonNullable<Json>
          fscm?: NonNullable<Json>
          id?: string
          integrations?: NonNullable<Json>
          owner_token_hash?: string | null
          project?: NonNullable<Json>
          scope?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          assessment?: NonNullable<Json>
          buyer_id?: string
          company?: NonNullable<Json>
          contact_center?: NonNullable<Json>
          created_at?: string
          crm?: NonNullable<Json>
          current_erp?: NonNullable<Json>
          fscm?: NonNullable<Json>
          id?: string
          integrations?: NonNullable<Json>
          owner_token_hash?: string | null
          project?: NonNullable<Json>
          scope?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      buyer_saved_state: {
        Row: {
          data: NonNullable<Json>
          plan_v2: Json | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          data?: NonNullable<Json>
          plan_v2?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          data?: NonNullable<Json>
          plan_v2?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      buyer_tool_events: {
        Row: {
          company_size: string | null
          id: string
          industry: string | null
          matched_partner_ids: string[]
          occurred_at: string
          product_key: string | null
          session_hash: string | null
          status: string
          tool: string
        }
        ComputedFields: never
        Insert: {
          company_size?: string | null
          id?: string
          industry?: string | null
          matched_partner_ids?: string[]
          occurred_at?: string
          product_key?: string | null
          session_hash?: string | null
          status: string
          tool: string
        }
        Update: {
          company_size?: string | null
          id?: string
          industry?: string | null
          matched_partner_ids?: string[]
          occurred_at?: string
          product_key?: string | null
          session_hash?: string | null
          status?: string
          tool?: string
        }
        Relationships: []
      }
      competence_guides: {
        Row: {
          created_at: string
          guide_type: string
          id: string
          intro: string | null
          product_area: string | null
          sections: NonNullable<Json>
          seo_description: string | null
          seo_title: string | null
          slug: string
          sort_order: number
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guide_type: string
          id?: string
          intro?: string | null
          product_area?: string | null
          sections?: NonNullable<Json>
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          sort_order?: number
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          guide_type?: string
          id?: string
          intro?: string | null
          product_area?: string | null
          sections?: NonNullable<Json>
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          sort_order?: number
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      competitor_csv_imports: {
        Row: {
          created_at: string
          domain: string
          export_date: string
          filename: string | null
          id: string
          rows_matched: number | null
          rows_total: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          domain: string
          export_date: string
          filename?: string | null
          id?: string
          rows_matched?: number | null
          rows_total?: number | null
        }
        Update: {
          created_at?: string
          domain?: string
          export_date?: string
          filename?: string | null
          id?: string
          rows_matched?: number | null
          rows_total?: number | null
        }
        Relationships: []
      }
      competitor_csv_rows: {
        Row: {
          group_tag: string | null
          id: number
          import_id: string
          keyword: string
          phrase_id: string | null
          position: number | null
          url: string | null
          volume: number | null
        }
        ComputedFields: never
        Insert: {
          group_tag?: string | null
          id?: number
          import_id: string
          keyword: string
          phrase_id?: string | null
          position?: number | null
          url?: string | null
          volume?: number | null
        }
        Update: {
          group_tag?: string | null
          id?: number
          import_id?: string
          keyword?: string
          phrase_id?: string | null
          position?: number | null
          url?: string | null
          volume?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "competitor_csv_rows_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "competitor_csv_imports"
            referencedColumns: ["id"]
          },
        ]
      }
      consent_daily: {
        Row: {
          accepted: number
          consent_version: string
          custom: number
          custom_marketing: number
          day: string
          declined: number
          shown: number
          site: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted?: number
          consent_version: string
          custom?: number
          custom_marketing?: number
          day: string
          declined?: number
          shown?: number
          site: string
          updated_at?: string
        }
        Update: {
          accepted?: number
          consent_version?: string
          custom?: number
          custom_marketing?: number
          day?: string
          declined?: number
          shown?: number
          site?: string
          updated_at?: string
        }
        Relationships: []
      }
      contact_attempt_blocked: {
        Row: {
          created_at: string
          id: string
          partner_id: string
          source_context: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          partner_id: string
          source_context?: string
        }
        Update: {
          created_at?: string
          id?: string
          partner_id?: string
          source_context?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_attempt_blocked_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "contact_attempt_blocked_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "contact_attempt_blocked_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_attempt_blocked_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_attempt_blocked_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      crawler_hits: {
        Row: {
          bot_id: string
          bot_label: string
          hit_at: string
          id: string
          ip_prefix: string | null
          path: string | null
          referrer: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          bot_id: string
          bot_label: string
          hit_at?: string
          id?: string
          ip_prefix?: string | null
          path?: string | null
          referrer?: string | null
          user_agent?: string | null
        }
        Update: {
          bot_id?: string
          bot_label?: string
          hit_at?: string
          id?: string
          ip_prefix?: string | null
          path?: string | null
          referrer?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      d365_video_ingest_state: {
        Row: {
          id: number
          is_running: boolean
          last_result: string | null
          last_run_at: string | null
          lease_until: string | null
          paused_at: string | null
          paused_reason: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          is_running?: boolean
          last_result?: string | null
          last_run_at?: string | null
          lease_until?: string | null
          paused_at?: string | null
          paused_reason?: string | null
          updated_at?: string
        }
        Update: {
          id?: number
          is_running?: boolean
          last_result?: string | null
          last_run_at?: string | null
          lease_until?: string | null
          paused_at?: string | null
          paused_reason?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      d365_video_sources: {
        Row: {
          channel_id: string
          channel_name: string
          channel_url: string | null
          created_at: string
          id: string
          is_active: boolean
          items_imported: number
          last_error: string | null
          last_fetched_at: string | null
          last_success_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          channel_name: string
          channel_url?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          items_imported?: number
          last_error?: string | null
          last_fetched_at?: string | null
          last_success_at?: string | null
          updated_at?: string
        }
        Update: {
          channel_id?: string
          channel_name?: string
          channel_url?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          items_imported?: number
          last_error?: string | null
          last_fetched_at?: string | null
          last_success_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      d365_videos: {
        Row: {
          ai_classified_at: string | null
          channel_id: string | null
          channel_name: string | null
          created_at: string
          description: string | null
          duration: string | null
          duration_seconds: number | null
          id: string
          language: string | null
          product_groups: string[]
          published_at: string | null
          question_types: string[]
          relevance_score: number
          source_id: string | null
          status: string
          summary_sv: string | null
          thumbnail_url: string | null
          title: string
          updated_at: string
          youtube_id: string
        }
        ComputedFields: never
        Insert: {
          ai_classified_at?: string | null
          channel_id?: string | null
          channel_name?: string | null
          created_at?: string
          description?: string | null
          duration?: string | null
          duration_seconds?: number | null
          id?: string
          language?: string | null
          product_groups?: string[]
          published_at?: string | null
          question_types?: string[]
          relevance_score?: number
          source_id?: string | null
          status?: string
          summary_sv?: string | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          youtube_id: string
        }
        Update: {
          ai_classified_at?: string | null
          channel_id?: string | null
          channel_name?: string | null
          created_at?: string
          description?: string | null
          duration?: string | null
          duration_seconds?: number | null
          id?: string
          language?: string | null
          product_groups?: string[]
          published_at?: string | null
          question_types?: string[]
          relevance_score?: number
          source_id?: string | null
          status?: string
          summary_sv?: string | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          youtube_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "d365_videos_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "d365_video_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      demand_events: {
        Row: {
          company_domain: string | null
          event_id: string
          event_type: string
          object: string
          occurred_at: string
          path: string | null
          site: string
        }
        ComputedFields: never
        Insert: {
          company_domain?: string | null
          event_id?: string
          event_type: string
          object: string
          occurred_at?: string
          path?: string | null
          site?: string
        }
        Update: {
          company_domain?: string | null
          event_id?: string
          event_type?: string
          object?: string
          occurred_at?: string
          path?: string | null
          site?: string
        }
        Relationships: []
      }
      editor_news_import_state: {
        Row: {
          id: string
          imported: number
          last_completed_at: string | null
          last_error: string | null
          lease_owner: string | null
          lease_until: string | null
        }
        ComputedFields: never
        Insert: {
          id: string
          imported?: number
          last_completed_at?: string | null
          last_error?: string | null
          lease_owner?: string | null
          lease_until?: string | null
        }
        Update: {
          id?: string
          imported?: number
          last_completed_at?: string | null
          last_error?: string | null
          lease_owner?: string | null
          lease_until?: string | null
        }
        Relationships: []
      }
      editorial_rewrites: {
        Row: {
          created_at: string
          decided_at: string | null
          id: string
          needs_review: boolean
          note: string | null
          old_title: string | null
          proposed_ingress: string | null
          proposed_title: string
          source_id: string
          source_table: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          id?: string
          needs_review?: boolean
          note?: string | null
          old_title?: string | null
          proposed_ingress?: string | null
          proposed_title: string
          source_id: string
          source_table: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          id?: string
          needs_review?: boolean
          note?: string | null
          old_title?: string | null
          proposed_ingress?: string | null
          proposed_title?: string
          source_id?: string
          source_table?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          subject: string | null
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status?: string
          subject?: string | null
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          subject?: string | null
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      forfragningar: {
        Row: {
          antal_anstallda: string
          beskrivning: string
          bransch: string | null
          created_at: string
          email: string
          id: string
          kalla: string | null
          landing_page: string | null
          namn: string
          partner_slugs: string[]
          prefill: NonNullable<Json>
          produkt: string
          roll: string | null
          samtycke: boolean
          session_pages: string[] | null
          source_page: string | null
          status: string
          tidplan: string
          tool_context: Json | null
        }
        ComputedFields: never
        Insert: {
          antal_anstallda: string
          beskrivning: string
          bransch?: string | null
          created_at?: string
          email: string
          id?: string
          kalla?: string | null
          landing_page?: string | null
          namn: string
          partner_slugs?: string[]
          prefill?: NonNullable<Json>
          produkt: string
          roll?: string | null
          samtycke?: boolean
          session_pages?: string[] | null
          source_page?: string | null
          status?: string
          tidplan: string
          tool_context?: Json | null
        }
        Update: {
          antal_anstallda?: string
          beskrivning?: string
          bransch?: string | null
          created_at?: string
          email?: string
          id?: string
          kalla?: string | null
          landing_page?: string | null
          namn?: string
          partner_slugs?: string[]
          prefill?: NonNullable<Json>
          produkt?: string
          roll?: string | null
          samtycke?: boolean
          session_pages?: string[] | null
          source_page?: string | null
          status?: string
          tidplan?: string
          tool_context?: Json | null
        }
        Relationships: []
      }
      funnel_events: {
        Row: {
          device: string | null
          event_name: string
          event_type: string
          id: string
          ip_anonymized: string | null
          landing_path: string | null
          metadata: NonNullable<Json>
          occurred_at: string
          page_path: string | null
          partner_slug: string | null
          session_id: string | null
          step: string | null
          step_number: number | null
          tool: string | null
          traffic_source: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          device?: string | null
          event_name: string
          event_type: string
          id?: string
          ip_anonymized?: string | null
          landing_path?: string | null
          metadata?: NonNullable<Json>
          occurred_at?: string
          page_path?: string | null
          partner_slug?: string | null
          session_id?: string | null
          step?: string | null
          step_number?: number | null
          tool?: string | null
          traffic_source?: string | null
          user_agent?: string | null
        }
        Update: {
          device?: string | null
          event_name?: string
          event_type?: string
          id?: string
          ip_anonymized?: string | null
          landing_path?: string | null
          metadata?: NonNullable<Json>
          occurred_at?: string
          page_path?: string | null
          partner_slug?: string | null
          session_id?: string | null
          step?: string | null
          step_number?: number | null
          tool?: string | null
          traffic_source?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      industry_pages: {
        Row: {
          ai_generated_at: string | null
          applications: NonNullable<Json>
          challenges: NonNullable<Json>
          created_at: string
          faq: NonNullable<Json>
          hero_image_url: string | null
          id: string
          intro: string | null
          is_published: boolean
          meta_description: string | null
          meta_title: string | null
          name: string
          processes: NonNullable<Json>
          related_industries: string[]
          roles: NonNullable<Json>
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_generated_at?: string | null
          applications?: NonNullable<Json>
          challenges?: NonNullable<Json>
          created_at?: string
          faq?: NonNullable<Json>
          hero_image_url?: string | null
          id?: string
          intro?: string | null
          is_published?: boolean
          meta_description?: string | null
          meta_title?: string | null
          name: string
          processes?: NonNullable<Json>
          related_industries?: string[]
          roles?: NonNullable<Json>
          slug: string
          updated_at?: string
        }
        Update: {
          ai_generated_at?: string | null
          applications?: NonNullable<Json>
          challenges?: NonNullable<Json>
          created_at?: string
          faq?: NonNullable<Json>
          hero_image_url?: string | null
          id?: string
          intro?: string | null
          is_published?: boolean
          meta_description?: string | null
          meta_title?: string | null
          name?: string
          processes?: NonNullable<Json>
          related_industries?: string[]
          roles?: NonNullable<Json>
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      inquiries: {
        Row: {
          advisory_case_id: string | null
          advisory_cta: string | null
          advisory_placement: string | null
          booking_status: string | null
          buyer_replied_at: string | null
          buyer_reply: string | null
          company: string
          consent_text_version: string | null
          contact_name: string
          created_at: string
          email: string
          followup_sent_at: string | null
          followup_token: string | null
          help_with: string | null
          id: string
          include_project: boolean | null
          inquiry_type: string
          is_advisory: boolean
          landing_page: string | null
          meeting_at: string | null
          meeting_held_at: string | null
          message: string | null
          page_type: string | null
          phone: string | null
          privacy_ack: boolean
          product_area: string | null
          project: Json | null
          referrer: string | null
          role: string | null
          session_id: string | null
          session_pages: string[] | null
          source_page: string | null
          source_site: string
          timeframe: string | null
          tool_context: Json | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
        }
        ComputedFields: never
        Insert: {
          advisory_case_id?: string | null
          advisory_cta?: string | null
          advisory_placement?: string | null
          booking_status?: string | null
          buyer_replied_at?: string | null
          buyer_reply?: string | null
          company: string
          consent_text_version?: string | null
          contact_name: string
          created_at?: string
          email: string
          followup_sent_at?: string | null
          followup_token?: string | null
          help_with?: string | null
          id?: string
          include_project?: boolean | null
          inquiry_type: string
          is_advisory?: boolean
          landing_page?: string | null
          meeting_at?: string | null
          meeting_held_at?: string | null
          message?: string | null
          page_type?: string | null
          phone?: string | null
          privacy_ack: boolean
          product_area?: string | null
          project?: Json | null
          referrer?: string | null
          role?: string | null
          session_id?: string | null
          session_pages?: string[] | null
          source_page?: string | null
          source_site?: string
          timeframe?: string | null
          tool_context?: Json | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Update: {
          advisory_case_id?: string | null
          advisory_cta?: string | null
          advisory_placement?: string | null
          booking_status?: string | null
          buyer_replied_at?: string | null
          buyer_reply?: string | null
          company?: string
          consent_text_version?: string | null
          contact_name?: string
          created_at?: string
          email?: string
          followup_sent_at?: string | null
          followup_token?: string | null
          help_with?: string | null
          id?: string
          include_project?: boolean | null
          inquiry_type?: string
          is_advisory?: boolean
          landing_page?: string | null
          meeting_at?: string | null
          meeting_held_at?: string | null
          message?: string | null
          page_type?: string | null
          phone?: string | null
          privacy_ack?: boolean
          product_area?: string | null
          project?: Json | null
          referrer?: string | null
          role?: string | null
          session_id?: string | null
          session_pages?: string[] | null
          source_page?: string | null
          source_site?: string
          timeframe?: string | null
          tool_context?: Json | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inquiries_advisory_case_id_fkey"
            columns: ["advisory_case_id"]
            isOneToOne: false
            referencedRelation: "advisory_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      inquiry_partners: {
        Row: {
          consent_text: string
          created_at: string
          id: string
          inquiry_id: string
          partner_slug: string
          share_consent: boolean
          status: string | null
          status_token: string | null
          status_updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          consent_text: string
          created_at?: string
          id?: string
          inquiry_id: string
          partner_slug: string
          share_consent: boolean
          status?: string | null
          status_token?: string | null
          status_updated_at?: string | null
        }
        Update: {
          consent_text?: string
          created_at?: string
          id?: string
          inquiry_id?: string
          partner_slug?: string
          share_consent?: boolean
          status?: string | null
          status_token?: string | null
          status_updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inquiry_partners_inquiry_id_fkey"
            columns: ["inquiry_id"]
            isOneToOne: false
            referencedRelation: "inquiries"
            referencedColumns: ["id"]
          },
        ]
      }
      internal_traffic_ips: {
        Row: {
          created_at: string
          ip: string
          note: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ip: string
          note?: string | null
        }
        Update: {
          created_at?: string
          ip?: string
          note?: string | null
        }
        Relationships: []
      }
      isv_bc_presentation: {
        Row: {
          bc_editorial_context: string | null
          bc_intro: string | null
          bc_seo_description: string | null
          bc_seo_title: string | null
          bc_slug: string | null
          bc_use_case: string | null
          solution_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bc_editorial_context?: string | null
          bc_intro?: string | null
          bc_seo_description?: string | null
          bc_seo_title?: string | null
          bc_slug?: string | null
          bc_use_case?: string | null
          solution_id: string
          updated_at?: string
        }
        Update: {
          bc_editorial_context?: string | null
          bc_intro?: string | null
          bc_seo_description?: string | null
          bc_seo_title?: string | null
          bc_slug?: string | null
          bc_use_case?: string | null
          solution_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "isv_bc_presentation_solution_id_fkey"
            columns: ["solution_id"]
            isOneToOne: true
            referencedRelation: "bc_isv_products_v1"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "isv_bc_presentation_solution_id_fkey"
            columns: ["solution_id"]
            isOneToOne: true
            referencedRelation: "guide_isv_solutions_v1"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "isv_bc_presentation_solution_id_fkey"
            columns: ["solution_id"]
            isOneToOne: true
            referencedRelation: "isv_products_d365_public"
            referencedColumns: ["solution_id"]
          },
          {
            foreignKeyName: "isv_bc_presentation_solution_id_fkey"
            columns: ["solution_id"]
            isOneToOne: true
            referencedRelation: "isv_solutions"
            referencedColumns: ["solution_id"]
          },
        ]
      }
      isv_import_changes: {
        Row: {
          created_at: string
          field: string
          id: string
          import_batch: string
          new_value: string | null
          old_value: string | null
          solution_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          field: string
          id?: string
          import_batch: string
          new_value?: string | null
          old_value?: string | null
          solution_id: string
        }
        Update: {
          created_at?: string
          field?: string
          id?: string
          import_batch?: string
          new_value?: string | null
          old_value?: string | null
          solution_id?: string
        }
        Relationships: []
      }
      isv_invitations: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          id: string
          reviewed_at: string | null
          reviewed_by: string | null
          scope: string
          solution_id: string
          solution_name: string
          status: string
          submitted_at: string | null
          token: string
          vendor_name: string | null
          vendor_slug: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          scope?: string
          solution_id: string
          solution_name: string
          status?: string
          submitted_at?: string | null
          token: string
          vendor_name?: string | null
          vendor_slug?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          scope?: string
          solution_id?: string
          solution_name?: string
          status?: string
          submitted_at?: string | null
          token?: string
          vendor_name?: string | null
          vendor_slug?: string | null
        }
        Relationships: []
      }
      isv_offers: {
        Row: {
          company_checked_at: string | null
          confirmation_sent_at: string | null
          contact_checked_at: string | null
          created_at: string
          declined_at: string | null
          first_viewed_at: string | null
          last_viewed_at: string | null
          note: string | null
          order_id: string | null
          order_started_at: string | null
          ordered_at: string | null
          pdf_downloaded_at: string | null
          revoked_at: string | null
          sent_at: string | null
          token: string
          updated_at: string
          vendor_slug: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          company_checked_at?: string | null
          confirmation_sent_at?: string | null
          contact_checked_at?: string | null
          created_at?: string
          declined_at?: string | null
          first_viewed_at?: string | null
          last_viewed_at?: string | null
          note?: string | null
          order_id?: string | null
          order_started_at?: string | null
          ordered_at?: string | null
          pdf_downloaded_at?: string | null
          revoked_at?: string | null
          sent_at?: string | null
          token: string
          updated_at?: string
          vendor_slug: string
          view_count?: number
        }
        Update: {
          company_checked_at?: string | null
          confirmation_sent_at?: string | null
          contact_checked_at?: string | null
          created_at?: string
          declined_at?: string | null
          first_viewed_at?: string | null
          last_viewed_at?: string | null
          note?: string | null
          order_id?: string | null
          order_started_at?: string | null
          ordered_at?: string | null
          pdf_downloaded_at?: string | null
          revoked_at?: string | null
          sent_at?: string | null
          token?: string
          updated_at?: string
          vendor_slug?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "isv_offers_vendor_slug_fkey"
            columns: ["vendor_slug"]
            isOneToOne: true
            referencedRelation: "isv_vendors"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "isv_offers_vendor_slug_fkey"
            columns: ["vendor_slug"]
            isOneToOne: true
            referencedRelation: "isv_vendors_d365_public"
            referencedColumns: ["slug"]
          },
        ]
      }
      isv_solution_analysis: {
        Row: {
          analysis_industry: string | null
          analysis_reviewed_at: string | null
          analysis_source_url: string | null
          implementation_class: string | null
          import_batch: string | null
          imported_at: string
          local_competence: string | null
          match_confidence: string | null
          match_type: string | null
          other_erp: string | null
          price_certainty: string | null
          price_info: string | null
          price_model: string | null
          price_source_url: string | null
          solution_id: string
          swedish_delivery_partners: string | null
          target_size: string | null
          technical_model: string | null
          technical_model_certainty: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          analysis_industry?: string | null
          analysis_reviewed_at?: string | null
          analysis_source_url?: string | null
          implementation_class?: string | null
          import_batch?: string | null
          imported_at?: string
          local_competence?: string | null
          match_confidence?: string | null
          match_type?: string | null
          other_erp?: string | null
          price_certainty?: string | null
          price_info?: string | null
          price_model?: string | null
          price_source_url?: string | null
          solution_id: string
          swedish_delivery_partners?: string | null
          target_size?: string | null
          technical_model?: string | null
          technical_model_certainty?: string | null
          updated_at?: string
        }
        Update: {
          analysis_industry?: string | null
          analysis_reviewed_at?: string | null
          analysis_source_url?: string | null
          implementation_class?: string | null
          import_batch?: string | null
          imported_at?: string
          local_competence?: string | null
          match_confidence?: string | null
          match_type?: string | null
          other_erp?: string | null
          price_certainty?: string | null
          price_info?: string | null
          price_model?: string | null
          price_source_url?: string | null
          solution_id?: string
          swedish_delivery_partners?: string | null
          target_size?: string | null
          technical_model?: string | null
          technical_model_certainty?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "isv_solution_analysis_solution_id_fkey"
            columns: ["solution_id"]
            isOneToOne: true
            referencedRelation: "bc_isv_products_v1"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "isv_solution_analysis_solution_id_fkey"
            columns: ["solution_id"]
            isOneToOne: true
            referencedRelation: "guide_isv_solutions_v1"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "isv_solution_analysis_solution_id_fkey"
            columns: ["solution_id"]
            isOneToOne: true
            referencedRelation: "isv_products_d365_public"
            referencedColumns: ["solution_id"]
          },
          {
            foreignKeyName: "isv_solution_analysis_solution_id_fkey"
            columns: ["solution_id"]
            isOneToOne: true
            referencedRelation: "isv_solutions"
            referencedColumns: ["solution_id"]
          },
        ]
      }
      isv_solution_markets: {
        Row: {
          availability: string
          checked_at: string | null
          country: string | null
          country_code: string
          created_at: string
          evidence_quality: string | null
          evidence_type: string | null
          id: string
          import_batch: string | null
          language: string | null
          local_competence: string | null
          local_delivery: string | null
          method_note: string | null
          named_partners: string | null
          reservation: string | null
          solution_id: string
          source_1: string | null
          source_2: string | null
          source_ref: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          availability: string
          checked_at?: string | null
          country?: string | null
          country_code: string
          created_at?: string
          evidence_quality?: string | null
          evidence_type?: string | null
          id?: string
          import_batch?: string | null
          language?: string | null
          local_competence?: string | null
          local_delivery?: string | null
          method_note?: string | null
          named_partners?: string | null
          reservation?: string | null
          solution_id: string
          source_1?: string | null
          source_2?: string | null
          source_ref?: string | null
          updated_at?: string
        }
        Update: {
          availability?: string
          checked_at?: string | null
          country?: string | null
          country_code?: string
          created_at?: string
          evidence_quality?: string | null
          evidence_type?: string | null
          id?: string
          import_batch?: string | null
          language?: string | null
          local_competence?: string | null
          local_delivery?: string | null
          method_note?: string | null
          named_partners?: string | null
          reservation?: string | null
          solution_id?: string
          source_1?: string | null
          source_2?: string | null
          source_ref?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "isv_solution_markets_solution_id_fkey"
            columns: ["solution_id"]
            isOneToOne: false
            referencedRelation: "bc_isv_products_v1"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "isv_solution_markets_solution_id_fkey"
            columns: ["solution_id"]
            isOneToOne: false
            referencedRelation: "guide_isv_solutions_v1"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "isv_solution_markets_solution_id_fkey"
            columns: ["solution_id"]
            isOneToOne: false
            referencedRelation: "isv_products_d365_public"
            referencedColumns: ["solution_id"]
          },
          {
            foreignKeyName: "isv_solution_markets_solution_id_fkey"
            columns: ["solution_id"]
            isOneToOne: false
            referencedRelation: "isv_solutions"
            referencedColumns: ["solution_id"]
          },
        ]
      }
      isv_solution_overrides: {
        Row: {
          admin_contact_email: string | null
          admin_contact_name: string | null
          admin_contact_phone: string | null
          combos: string[] | null
          created_at: string
          industries: string[]
          partner_slugs: string[]
          products: string[]
          sales_contact_email: string | null
          sales_contact_name: string | null
          sales_contact_phone: string | null
          short_description: string | null
          solution_id: string
          updated_at: string
          use_cases: string[] | null
          vendor_contact_email: string | null
          vendor_contact_name: string | null
          vendor_name: string | null
          vendor_updated_at: string | null
          vendor_website: string | null
          what: string | null
          when_fits: string | null
        }
        ComputedFields: never
        Insert: {
          admin_contact_email?: string | null
          admin_contact_name?: string | null
          admin_contact_phone?: string | null
          combos?: string[] | null
          created_at?: string
          industries?: string[]
          partner_slugs?: string[]
          products?: string[]
          sales_contact_email?: string | null
          sales_contact_name?: string | null
          sales_contact_phone?: string | null
          short_description?: string | null
          solution_id: string
          updated_at?: string
          use_cases?: string[] | null
          vendor_contact_email?: string | null
          vendor_contact_name?: string | null
          vendor_name?: string | null
          vendor_updated_at?: string | null
          vendor_website?: string | null
          what?: string | null
          when_fits?: string | null
        }
        Update: {
          admin_contact_email?: string | null
          admin_contact_name?: string | null
          admin_contact_phone?: string | null
          combos?: string[] | null
          created_at?: string
          industries?: string[]
          partner_slugs?: string[]
          products?: string[]
          sales_contact_email?: string | null
          sales_contact_name?: string | null
          sales_contact_phone?: string | null
          short_description?: string | null
          solution_id?: string
          updated_at?: string
          use_cases?: string[] | null
          vendor_contact_email?: string | null
          vendor_contact_name?: string | null
          vendor_name?: string | null
          vendor_updated_at?: string | null
          vendor_website?: string | null
          what?: string | null
          when_fits?: string | null
        }
        Relationships: []
      }
      isv_solutions: {
        Row: {
          appsource_rating: number | null
          appsource_rating_count: number | null
          appsource_url: string | null
          best_for: string | null
          business_central_relevance: string | null
          category: string
          combos: string[]
          confirmation_status: string
          considerations: string | null
          contact_center_relevance: string | null
          created_at: string
          customer_cases: NonNullable<Json>
          customer_insights_relevance: string | null
          customer_service_relevance: string | null
          delivery_model: string
          demo_video_url: string | null
          editorial_tier: string | null
          field_service_relevance: string | null
          finance_relevance: string
          geo: string[]
          id: string
          industries: string[]
          industry_focus: string[]
          information_status: string
          integration_evidence: NonNullable<Json>
          is_published: boolean
          last_verified_date: string | null
          lifecycle_note: string | null
          lifecycle_status: string
          logo_url: string | null
          name: string
          nordic_relevance: string | null
          partner_evidence: NonNullable<Json>
          partner_slugs: string[]
          premium_product: boolean
          product_features: NonNullable<Json>
          product_gallery: NonNullable<Json>
          product_source: string
          products: string[]
          publication_wave: string | null
          publish_businesscentral: boolean
          publish_d365: boolean
          publish_d365guide: boolean
          sales_relevance: string | null
          short_description: string | null
          solution_id: string
          solution_kind: string | null
          sort_order: number
          source_status: string | null
          source_url: string | null
          subcategory: string | null
          successor_solution_id: string | null
          supply_chain_relevance: string
          tags: string[]
          tier: string
          type: string
          updated_at: string
          use_cases: string[]
          vendor: string
          vendor_slug: string | null
          vendor_updated_at: string | null
          vendor_website: string | null
          verification_status: string
          verified_at: string | null
          what: string | null
          when_fits: string | null
        }
        ComputedFields: never
        Insert: {
          appsource_rating?: number | null
          appsource_rating_count?: number | null
          appsource_url?: string | null
          best_for?: string | null
          business_central_relevance?: string | null
          category?: string
          combos?: string[]
          confirmation_status?: string
          considerations?: string | null
          contact_center_relevance?: string | null
          created_at?: string
          customer_cases?: NonNullable<Json>
          customer_insights_relevance?: string | null
          customer_service_relevance?: string | null
          delivery_model?: string
          demo_video_url?: string | null
          editorial_tier?: string | null
          field_service_relevance?: string | null
          finance_relevance?: string
          geo?: string[]
          id?: string
          industries?: string[]
          industry_focus?: string[]
          information_status?: string
          integration_evidence?: NonNullable<Json>
          is_published?: boolean
          last_verified_date?: string | null
          lifecycle_note?: string | null
          lifecycle_status?: string
          logo_url?: string | null
          name: string
          nordic_relevance?: string | null
          partner_evidence?: NonNullable<Json>
          partner_slugs?: string[]
          premium_product?: boolean
          product_features?: NonNullable<Json>
          product_gallery?: NonNullable<Json>
          product_source?: string
          products?: string[]
          publication_wave?: string | null
          publish_businesscentral?: boolean
          publish_d365?: boolean
          publish_d365guide?: boolean
          sales_relevance?: string | null
          short_description?: string | null
          solution_id: string
          solution_kind?: string | null
          sort_order?: number
          source_status?: string | null
          source_url?: string | null
          subcategory?: string | null
          successor_solution_id?: string | null
          supply_chain_relevance?: string
          tags?: string[]
          tier?: string
          type?: string
          updated_at?: string
          use_cases?: string[]
          vendor: string
          vendor_slug?: string | null
          vendor_updated_at?: string | null
          vendor_website?: string | null
          verification_status?: string
          verified_at?: string | null
          what?: string | null
          when_fits?: string | null
        }
        Update: {
          appsource_rating?: number | null
          appsource_rating_count?: number | null
          appsource_url?: string | null
          best_for?: string | null
          business_central_relevance?: string | null
          category?: string
          combos?: string[]
          confirmation_status?: string
          considerations?: string | null
          contact_center_relevance?: string | null
          created_at?: string
          customer_cases?: NonNullable<Json>
          customer_insights_relevance?: string | null
          customer_service_relevance?: string | null
          delivery_model?: string
          demo_video_url?: string | null
          editorial_tier?: string | null
          field_service_relevance?: string | null
          finance_relevance?: string
          geo?: string[]
          id?: string
          industries?: string[]
          industry_focus?: string[]
          information_status?: string
          integration_evidence?: NonNullable<Json>
          is_published?: boolean
          last_verified_date?: string | null
          lifecycle_note?: string | null
          lifecycle_status?: string
          logo_url?: string | null
          name?: string
          nordic_relevance?: string | null
          partner_evidence?: NonNullable<Json>
          partner_slugs?: string[]
          premium_product?: boolean
          product_features?: NonNullable<Json>
          product_gallery?: NonNullable<Json>
          product_source?: string
          products?: string[]
          publication_wave?: string | null
          publish_businesscentral?: boolean
          publish_d365?: boolean
          publish_d365guide?: boolean
          sales_relevance?: string | null
          short_description?: string | null
          solution_id?: string
          solution_kind?: string | null
          sort_order?: number
          source_status?: string | null
          source_url?: string | null
          subcategory?: string | null
          successor_solution_id?: string | null
          supply_chain_relevance?: string
          tags?: string[]
          tier?: string
          type?: string
          updated_at?: string
          use_cases?: string[]
          vendor?: string
          vendor_slug?: string | null
          vendor_updated_at?: string | null
          vendor_website?: string | null
          verification_status?: string
          verified_at?: string | null
          what?: string | null
          when_fits?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "isv_solutions_vendor_slug_fkey"
            columns: ["vendor_slug"]
            isOneToOne: false
            referencedRelation: "isv_vendors"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "isv_solutions_vendor_slug_fkey"
            columns: ["vendor_slug"]
            isOneToOne: false
            referencedRelation: "isv_vendors_d365_public"
            referencedColumns: ["slug"]
          },
        ]
      }
      isv_submissions: {
        Row: {
          combos: string[]
          confirm_information: boolean
          contact_email: string | null
          contact_name: string | null
          id: string
          industries: string[]
          invitation_id: string
          kind: string
          notes: string | null
          partner_slugs: string[]
          payload: NonNullable<Json>
          products: string[]
          request_publication: boolean
          reviewed_at: string | null
          short_description: string | null
          solution_id: string
          status: string
          submitted_at: string
          use_cases: string[]
          vendor_slug: string | null
          vendor_website: string | null
          what: string | null
          when_fits: string | null
        }
        ComputedFields: never
        Insert: {
          combos?: string[]
          confirm_information?: boolean
          contact_email?: string | null
          contact_name?: string | null
          id?: string
          industries?: string[]
          invitation_id: string
          kind?: string
          notes?: string | null
          partner_slugs?: string[]
          payload?: NonNullable<Json>
          products?: string[]
          request_publication?: boolean
          reviewed_at?: string | null
          short_description?: string | null
          solution_id: string
          status?: string
          submitted_at?: string
          use_cases?: string[]
          vendor_slug?: string | null
          vendor_website?: string | null
          what?: string | null
          when_fits?: string | null
        }
        Update: {
          combos?: string[]
          confirm_information?: boolean
          contact_email?: string | null
          contact_name?: string | null
          id?: string
          industries?: string[]
          invitation_id?: string
          kind?: string
          notes?: string | null
          partner_slugs?: string[]
          payload?: NonNullable<Json>
          products?: string[]
          request_publication?: boolean
          reviewed_at?: string | null
          short_description?: string | null
          solution_id?: string
          status?: string
          submitted_at?: string
          use_cases?: string[]
          vendor_slug?: string | null
          vendor_website?: string | null
          what?: string | null
          when_fits?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "isv_submissions_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "isv_invitations"
            referencedColumns: ["id"]
          },
        ]
      }
      isv_vendor_contacts: {
        Row: {
          contact_email: string | null
          contact_linkedin: string | null
          contact_name: string | null
          contact_title: string | null
          created_at: string
          id: string
          updated_at: string
          vendor_slug: string
        }
        ComputedFields: never
        Insert: {
          contact_email?: string | null
          contact_linkedin?: string | null
          contact_name?: string | null
          contact_title?: string | null
          created_at?: string
          id?: string
          updated_at?: string
          vendor_slug: string
        }
        Update: {
          contact_email?: string | null
          contact_linkedin?: string | null
          contact_name?: string | null
          contact_title?: string | null
          created_at?: string
          id?: string
          updated_at?: string
          vendor_slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "isv_vendor_contacts_vendor_slug_fkey"
            columns: ["vendor_slug"]
            isOneToOne: false
            referencedRelation: "isv_vendors"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "isv_vendor_contacts_vendor_slug_fkey"
            columns: ["vendor_slug"]
            isOneToOne: false
            referencedRelation: "isv_vendors_d365_public"
            referencedColumns: ["slug"]
          },
        ]
      }
      isv_vendor_internal: {
        Row: {
          buyer_opportunity_agreement_status: string
          contact_email: string | null
          contact_linkedin: string | null
          contact_name: string | null
          contact_phone: string | null
          contact_title: string | null
          logo_candidate_url: string | null
          logo_source: string | null
          logo_status: string
          presence_agreement_signed: boolean
          presence_annual_fee: number | null
          presence_end_date: string | null
          presence_extra_products: number
          presence_notes: string | null
          presence_start_date: string | null
          updated_at: string
          vendor_slug: string
        }
        ComputedFields: never
        Insert: {
          buyer_opportunity_agreement_status?: string
          contact_email?: string | null
          contact_linkedin?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contact_title?: string | null
          logo_candidate_url?: string | null
          logo_source?: string | null
          logo_status?: string
          presence_agreement_signed?: boolean
          presence_annual_fee?: number | null
          presence_end_date?: string | null
          presence_extra_products?: number
          presence_notes?: string | null
          presence_start_date?: string | null
          updated_at?: string
          vendor_slug: string
        }
        Update: {
          buyer_opportunity_agreement_status?: string
          contact_email?: string | null
          contact_linkedin?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contact_title?: string | null
          logo_candidate_url?: string | null
          logo_source?: string | null
          logo_status?: string
          presence_agreement_signed?: boolean
          presence_annual_fee?: number | null
          presence_end_date?: string | null
          presence_extra_products?: number
          presence_notes?: string | null
          presence_start_date?: string | null
          updated_at?: string
          vendor_slug?: string
        }
        Relationships: []
      }
      isv_vendors: {
        Row: {
          confirmation_status: string
          created_at: string
          description: string | null
          extra_premium_products: number
          gtm_model: string | null
          id: string
          information_status: string
          last_verified_date: string | null
          logo_url: string | null
          name: string
          office_city: string | null
          office_country: string | null
          office_scope: string | null
          partner_slug: string | null
          premium_vendor: boolean
          profile_source: string
          publication_status: string
          publish_businesscentral: boolean
          publish_d365: boolean
          publish_d365guide: boolean
          slug: string
          updated_at: string
          vendor_updated_at: string | null
          verification_status: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          confirmation_status?: string
          created_at?: string
          description?: string | null
          extra_premium_products?: number
          gtm_model?: string | null
          id?: string
          information_status?: string
          last_verified_date?: string | null
          logo_url?: string | null
          name: string
          office_city?: string | null
          office_country?: string | null
          office_scope?: string | null
          partner_slug?: string | null
          premium_vendor?: boolean
          profile_source?: string
          publication_status?: string
          publish_businesscentral?: boolean
          publish_d365?: boolean
          publish_d365guide?: boolean
          slug: string
          updated_at?: string
          vendor_updated_at?: string | null
          verification_status?: string
          website?: string | null
        }
        Update: {
          confirmation_status?: string
          created_at?: string
          description?: string | null
          extra_premium_products?: number
          gtm_model?: string | null
          id?: string
          information_status?: string
          last_verified_date?: string | null
          logo_url?: string | null
          name?: string
          office_city?: string | null
          office_country?: string | null
          office_scope?: string | null
          partner_slug?: string | null
          premium_vendor?: boolean
          profile_source?: string
          publication_status?: string
          publish_businesscentral?: boolean
          publish_d365?: boolean
          publish_d365guide?: boolean
          slug?: string
          updated_at?: string
          vendor_updated_at?: string | null
          verification_status?: string
          website?: string | null
        }
        Relationships: []
      }
      knowledge_article_assessments: {
        Row: {
          ai_suggestion: Json | null
          article_id: string
          created_at: string
          discovered_at: string
          ingest_method: string
          intake_source: string | null
          not_publish_reasons: string[]
          recommendation: string | null
          relevance_reason: string | null
          relevance_score: number | null
          updated_at: string
          verification_notes: string | null
        }
        ComputedFields: never
        Insert: {
          ai_suggestion?: Json | null
          article_id: string
          created_at?: string
          discovered_at?: string
          ingest_method?: string
          intake_source?: string | null
          not_publish_reasons?: string[]
          recommendation?: string | null
          relevance_reason?: string | null
          relevance_score?: number | null
          updated_at?: string
          verification_notes?: string | null
        }
        Update: {
          ai_suggestion?: Json | null
          article_id?: string
          created_at?: string
          discovered_at?: string
          ingest_method?: string
          intake_source?: string | null
          not_publish_reasons?: string[]
          recommendation?: string | null
          relevance_reason?: string | null
          relevance_score?: number | null
          updated_at?: string
          verification_notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_article_assessments_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: true
            referencedRelation: "knowledge_articles"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_articles: {
        Row: {
          analysis: Json | null
          article_section: string | null
          availability_status: string | null
          body_html: string | null
          category: string
          content_type: string
          context_until: string | null
          created_at: string
          cta_label: string | null
          cta_url: string | null
          customer_status: string | null
          description: string | null
          editorial_priority: number
          editorial_status: string | null
          extra_sources: NonNullable<Json>
          fact_checked_at: string | null
          format: string
          hero_caption: string | null
          id: string
          image_url: string | null
          industry: string | null
          is_published: boolean
          meta_description: string | null
          meta_title: string | null
          needs_verification: boolean
          partner_slugs: string[]
          product_keys: string[]
          published_at: string | null
          reading_time_minutes: number | null
          recommended_action: string | null
          slug: string | null
          source_filename: string | null
          source_name: string | null
          source_published_at: string | null
          source_url: string | null
          tags: string[]
          target_roles: string[]
          theme: string | null
          title: string
          topic: string | null
          updated_at: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          analysis?: Json | null
          article_section?: string | null
          availability_status?: string | null
          body_html?: string | null
          category?: string
          content_type?: string
          context_until?: string | null
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          customer_status?: string | null
          description?: string | null
          editorial_priority?: number
          editorial_status?: string | null
          extra_sources?: NonNullable<Json>
          fact_checked_at?: string | null
          format?: string
          hero_caption?: string | null
          id?: string
          image_url?: string | null
          industry?: string | null
          is_published?: boolean
          meta_description?: string | null
          meta_title?: string | null
          needs_verification?: boolean
          partner_slugs?: string[]
          product_keys?: string[]
          published_at?: string | null
          reading_time_minutes?: number | null
          recommended_action?: string | null
          slug?: string | null
          source_filename?: string | null
          source_name?: string | null
          source_published_at?: string | null
          source_url?: string | null
          tags?: string[]
          target_roles?: string[]
          theme?: string | null
          title: string
          topic?: string | null
          updated_at?: string
          url?: string | null
        }
        Update: {
          analysis?: Json | null
          article_section?: string | null
          availability_status?: string | null
          body_html?: string | null
          category?: string
          content_type?: string
          context_until?: string | null
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          customer_status?: string | null
          description?: string | null
          editorial_priority?: number
          editorial_status?: string | null
          extra_sources?: NonNullable<Json>
          fact_checked_at?: string | null
          format?: string
          hero_caption?: string | null
          id?: string
          image_url?: string | null
          industry?: string | null
          is_published?: boolean
          meta_description?: string | null
          meta_title?: string | null
          needs_verification?: boolean
          partner_slugs?: string[]
          product_keys?: string[]
          published_at?: string | null
          reading_time_minutes?: number | null
          recommended_action?: string | null
          slug?: string | null
          source_filename?: string | null
          source_name?: string | null
          source_published_at?: string | null
          source_url?: string | null
          tags?: string[]
          target_roles?: string[]
          theme?: string | null
          title?: string
          topic?: string | null
          updated_at?: string
          url?: string | null
        }
        Relationships: []
      }
      lead_partner_confirmations: {
        Row: {
          confirmed_at: string | null
          created_at: string
          expires_at: string
          id: string
          lead_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          confirmed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          lead_id: string
          token_hash: string
        }
        Update: {
          confirmed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          lead_id?: string
          token_hash?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          admin_notes: string | null
          assigned_partners: string[] | null
          attribution_news_id: string | null
          attribution_source: string | null
          company_name: string
          company_size: string | null
          consent_contact: boolean
          consent_partner_share: boolean
          consent_text_version: string | null
          contact_name: string
          created_at: string
          email: string
          forwarded_at: string | null
          id: string
          industry: string | null
          is_partner_self: boolean
          landing_page: string | null
          message: string | null
          phone: string | null
          role: string | null
          selected_product: string | null
          session_pages: string[] | null
          source_page: string | null
          source_type: string | null
          status: string
          submission_id: string | null
          tool_context: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          assigned_partners?: string[] | null
          attribution_news_id?: string | null
          attribution_source?: string | null
          company_name: string
          company_size?: string | null
          consent_contact?: boolean
          consent_partner_share?: boolean
          consent_text_version?: string | null
          contact_name: string
          created_at?: string
          email: string
          forwarded_at?: string | null
          id?: string
          industry?: string | null
          is_partner_self?: boolean
          landing_page?: string | null
          message?: string | null
          phone?: string | null
          role?: string | null
          selected_product?: string | null
          session_pages?: string[] | null
          source_page?: string | null
          source_type?: string | null
          status?: string
          submission_id?: string | null
          tool_context?: Json | null
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          assigned_partners?: string[] | null
          attribution_news_id?: string | null
          attribution_source?: string | null
          company_name?: string
          company_size?: string | null
          consent_contact?: boolean
          consent_partner_share?: boolean
          consent_text_version?: string | null
          contact_name?: string
          created_at?: string
          email?: string
          forwarded_at?: string | null
          id?: string
          industry?: string | null
          is_partner_self?: boolean
          landing_page?: string | null
          message?: string | null
          phone?: string | null
          role?: string | null
          selected_product?: string | null
          session_pages?: string[] | null
          source_page?: string | null
          source_type?: string | null
          status?: string
          submission_id?: string | null
          tool_context?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_attribution_news_id_fkey"
            columns: ["attribution_news_id"]
            isOneToOne: false
            referencedRelation: "partner_news"
            referencedColumns: ["id"]
          },
        ]
      }
      market_insight_reports: {
        Row: {
          approved_at: string | null
          comments: NonNullable<Json>
          created_at: string
          html: string
          id: string
          intro: string
          mail_html: string
          note: string
          period: string
          period_end: string
          period_start: string
          status: string
          summary: NonNullable<Json>
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          comments?: NonNullable<Json>
          created_at?: string
          html: string
          id?: string
          intro?: string
          mail_html: string
          note?: string
          period: string
          period_end: string
          period_start: string
          status?: string
          summary?: NonNullable<Json>
          title: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          comments?: NonNullable<Json>
          created_at?: string
          html?: string
          id?: string
          intro?: string
          mail_html?: string
          note?: string
          period?: string
          period_end?: string
          period_start?: string
          status?: string
          summary?: NonNullable<Json>
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      market_report_stats: {
        Row: {
          created_at: string
          group_key: string
          id: string
          is_active: boolean
          label: string
          note: string
          sort_order: number
          suffix: string | null
          updated_at: string
          value: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_key?: string
          id?: string
          is_active?: boolean
          label: string
          note?: string
          sort_order?: number
          suffix?: string | null
          updated_at?: string
          value?: number
        }
        Update: {
          created_at?: string
          group_key?: string
          id?: string
          is_active?: boolean
          label?: string
          note?: string
          sort_order?: number
          suffix?: string | null
          updated_at?: string
          value?: number
        }
        Relationships: []
      }
      miljonfraga_images: {
        Row: {
          created_at: string
          focus_x: number
          focus_y: number
          id: string
          name: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          focus_x?: number
          focus_y?: number
          id?: string
          name: string
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          focus_x?: number
          focus_y?: number
          id?: string
          name?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      miljonfraga_votes: {
        Row: {
          choice: string
          created_at: string
          id: string
          net_hash: string | null
          question_id: string
          voter_hash: string
        }
        ComputedFields: never
        Insert: {
          choice: string
          created_at?: string
          id?: string
          net_hash?: string | null
          question_id: string
          voter_hash: string
        }
        Update: {
          choice?: string
          created_at?: string
          id?: string
          net_hash?: string | null
          question_id?: string
          voter_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "miljonfraga_votes_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "miljonfragor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "miljonfraga_votes_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "miljonfragor_public"
            referencedColumns: ["id"]
          },
        ]
      }
      miljonfragor: {
        Row: {
          advice: string | null
          answer_a: string
          answer_b: string
          answer_c: string
          answer_d: string
          category: string
          comment: string | null
          comment_published: boolean
          created_at: string
          id: string
          image_id: string | null
          internal_title: string
          linkedin_text: string | null
          next_step: Json | null
          number: number
          og_image_url: string | null
          published_at: string | null
          question: string
          related_links: NonNullable<Json>
          seo_description: string | null
          seo_title: string | null
          slug: string
          sort_order: number
          status: string
          updated_at: string
          voting_open: boolean
        }
        ComputedFields: never
        Insert: {
          advice?: string | null
          answer_a?: string
          answer_b?: string
          answer_c?: string
          answer_d?: string
          category?: string
          comment?: string | null
          comment_published?: boolean
          created_at?: string
          id?: string
          image_id?: string | null
          internal_title?: string
          linkedin_text?: string | null
          next_step?: Json | null
          number?: number
          og_image_url?: string | null
          published_at?: string | null
          question?: string
          related_links?: NonNullable<Json>
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          sort_order?: number
          status?: string
          updated_at?: string
          voting_open?: boolean
        }
        Update: {
          advice?: string | null
          answer_a?: string
          answer_b?: string
          answer_c?: string
          answer_d?: string
          category?: string
          comment?: string | null
          comment_published?: boolean
          created_at?: string
          id?: string
          image_id?: string | null
          internal_title?: string
          linkedin_text?: string | null
          next_step?: Json | null
          number?: number
          og_image_url?: string | null
          published_at?: string | null
          question?: string
          related_links?: NonNullable<Json>
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          sort_order?: number
          status?: string
          updated_at?: string
          voting_open?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "miljonfragor_image_id_fkey"
            columns: ["image_id"]
            isOneToOne: false
            referencedRelation: "miljonfraga_images"
            referencedColumns: ["id"]
          },
        ]
      }
      needs_analysis_submissions: {
        Row: {
          analysis: string
          company: string | null
          created_at: string
          email: string
          id: string
          name: string | null
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          analysis: string
          company?: string | null
          created_at?: string
          email: string
          id?: string
          name?: string | null
          phone?: string | null
        }
        Update: {
          analysis?: string
          company?: string | null
          created_at?: string
          email?: string
          id?: string
          name?: string | null
          phone?: string | null
        }
        Relationships: []
      }
      newsletter_content: {
        Row: {
          body: string
          id: string
          stats_month: string | null
          subject: string
          summary: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          id?: string
          stats_month?: string | null
          subject: string
          summary: string
          updated_at?: string
        }
        Update: {
          body?: string
          id?: string
          stats_month?: string | null
          subject?: string
          summary?: string
          updated_at?: string
        }
        Relationships: []
      }
      newsletter_deliveries: {
        Row: {
          created_at: string
          email: string
          error: string | null
          id: string
          issue_id: string
          level: string | null
          message_id: string | null
          sent_at: string | null
          status: string
          subscriber_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          error?: string | null
          id?: string
          issue_id: string
          level?: string | null
          message_id?: string | null
          sent_at?: string | null
          status: string
          subscriber_id: string
        }
        Update: {
          created_at?: string
          email?: string
          error?: string | null
          id?: string
          issue_id?: string
          level?: string | null
          message_id?: string | null
          sent_at?: string | null
          status?: string
          subscriber_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "newsletter_deliveries_issue_id_fkey"
            columns: ["issue_id"]
            isOneToOne: false
            referencedRelation: "newsletter_issues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "newsletter_deliveries_subscriber_id_fkey"
            columns: ["subscriber_id"]
            isOneToOne: false
            referencedRelation: "newsletter_subscribers"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_issues: {
        Row: {
          bc_partner: NonNullable<Json>
          failed_count: number
          generated_at: string | null
          html: string
          id: string
          issue: string
          lead_texts: NonNullable<Json>
          list: string
          partner_badges: NonNullable<Json>
          partner_levels: NonNullable<Json>
          partner_names: NonNullable<Json>
          partner_sections: NonNullable<Json>
          period: string | null
          preheader: string
          recipients: number
          sent_at: string | null
          sent_count: number
          status: string
          subject: string
          test_sent_at: string | null
          type: string
          uploaded_at: string
        }
        ComputedFields: never
        Insert: {
          bc_partner?: NonNullable<Json>
          failed_count?: number
          generated_at?: string | null
          html: string
          id?: string
          issue: string
          lead_texts?: NonNullable<Json>
          list: string
          partner_badges?: NonNullable<Json>
          partner_levels?: NonNullable<Json>
          partner_names?: NonNullable<Json>
          partner_sections?: NonNullable<Json>
          period?: string | null
          preheader?: string
          recipients?: number
          sent_at?: string | null
          sent_count?: number
          status?: string
          subject: string
          test_sent_at?: string | null
          type: string
          uploaded_at?: string
        }
        Update: {
          bc_partner?: NonNullable<Json>
          failed_count?: number
          generated_at?: string | null
          html?: string
          id?: string
          issue?: string
          lead_texts?: NonNullable<Json>
          list?: string
          partner_badges?: NonNullable<Json>
          partner_levels?: NonNullable<Json>
          partner_names?: NonNullable<Json>
          partner_sections?: NonNullable<Json>
          period?: string | null
          preheader?: string
          recipients?: number
          sent_at?: string | null
          sent_count?: number
          status?: string
          subject?: string
          test_sent_at?: string | null
          type?: string
          uploaded_at?: string
        }
        Relationships: []
      }
      newsletter_partner_deliveries: {
        Row: {
          created_at: string
          error: string | null
          id: string
          issue_id: string
          message_id: string | null
          partner_slug: string
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          id?: string
          issue_id: string
          message_id?: string | null
          partner_slug: string
          sent_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          error?: string | null
          id?: string
          issue_id?: string
          message_id?: string | null
          partner_slug?: string
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "newsletter_partner_deliveries_issue_id_fkey"
            columns: ["issue_id"]
            isOneToOne: false
            referencedRelation: "newsletter_issues"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_subscribers: {
        Row: {
          audience: string | null
          company: string | null
          confirmation_expires_at: string | null
          confirmation_sent_at: string | null
          confirmation_token_hash: string
          confirmed_at: string | null
          consent_text_version: string
          contact_optout: boolean
          contact_optout_at: string | null
          created_at: string
          email: string
          first_name: string | null
          id: string
          isv_slug: string | null
          last_name: string | null
          list: string
          partner_slug: string | null
          pending_details: Json | null
          source_page: string | null
          status: string
          subscribed_at: string
          title: string | null
          unsubscribe_requested_at: string | null
          unsubscribe_token: string
          unsubscribe_token_hash: string
          unsubscribed_at: string | null
          updated_at: string
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        ComputedFields: never
        Insert: {
          audience?: string | null
          company?: string | null
          confirmation_expires_at?: string | null
          confirmation_sent_at?: string | null
          confirmation_token_hash?: string
          confirmed_at?: string | null
          consent_text_version: string
          contact_optout?: boolean
          contact_optout_at?: string | null
          created_at?: string
          email: string
          first_name?: string | null
          id?: string
          isv_slug?: string | null
          last_name?: string | null
          list?: string
          partner_slug?: string | null
          pending_details?: Json | null
          source_page?: string | null
          status?: string
          subscribed_at?: string
          title?: string | null
          unsubscribe_requested_at?: string | null
          unsubscribe_token?: string
          unsubscribe_token_hash?: string
          unsubscribed_at?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          audience?: string | null
          company?: string | null
          confirmation_expires_at?: string | null
          confirmation_sent_at?: string | null
          confirmation_token_hash?: string
          confirmed_at?: string | null
          consent_text_version?: string
          contact_optout?: boolean
          contact_optout_at?: string | null
          created_at?: string
          email?: string
          first_name?: string | null
          id?: string
          isv_slug?: string | null
          last_name?: string | null
          list?: string
          partner_slug?: string | null
          pending_details?: Json | null
          source_page?: string | null
          status?: string
          subscribed_at?: string
          title?: string | null
          unsubscribe_requested_at?: string | null
          unsubscribe_token?: string
          unsubscribe_token_hash?: string
          unsubscribed_at?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: []
      }
      not_found_events: {
        Row: {
          full_url: string | null
          geo_country: string | null
          geo_country_code: string | null
          id: string
          ip_anonymized: string | null
          is_bot: boolean
          occurred_at: string
          path: string
          referrer: string | null
          resolved: boolean
          resolved_note: string | null
          session_id: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          full_url?: string | null
          geo_country?: string | null
          geo_country_code?: string | null
          id?: string
          ip_anonymized?: string | null
          is_bot?: boolean
          occurred_at?: string
          path: string
          referrer?: string | null
          resolved?: boolean
          resolved_note?: string | null
          session_id?: string | null
          user_agent?: string | null
        }
        Update: {
          full_url?: string | null
          geo_country?: string | null
          geo_country_code?: string | null
          id?: string
          ip_anonymized?: string | null
          is_bot?: boolean
          occurred_at?: string
          path?: string
          referrer?: string | null
          resolved?: boolean
          resolved_note?: string | null
          session_id?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      page_stage_rule_drafts: {
        Row: {
          active: boolean
          comment: string | null
          created_at: string
          existing_customer_context: boolean
          id: string
          pattern: string
          priority: number
          stage: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          comment?: string | null
          created_at?: string
          existing_customer_context?: boolean
          id?: string
          pattern: string
          priority?: number
          stage: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          comment?: string | null
          created_at?: string
          existing_customer_context?: boolean
          id?: string
          pattern?: string
          priority?: number
          stage?: string
          updated_at?: string
        }
        Relationships: []
      }
      page_stage_rules: {
        Row: {
          active: boolean
          comment: string | null
          created_at: string
          existing_customer_context: boolean
          id: string
          pattern: string
          priority: number
          stage: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          comment?: string | null
          created_at?: string
          existing_customer_context?: boolean
          id?: string
          pattern: string
          priority?: number
          stage: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          comment?: string | null
          created_at?: string
          existing_customer_context?: boolean
          id?: string
          pattern?: string
          priority?: number
          stage?: string
          updated_at?: string
        }
        Relationships: []
      }
      page_stage_versions: {
        Row: {
          changed_views: number
          comment: string | null
          created_at: string
          kind: string
          restored_from: number | null
          rules: NonNullable<Json>
          tag_rules: Json | null
          version: number
        }
        ComputedFields: never
        Insert: {
          changed_views?: number
          comment?: string | null
          created_at?: string
          kind?: string
          restored_from?: number | null
          rules: NonNullable<Json>
          tag_rules?: Json | null
          version: number
        }
        Update: {
          changed_views?: number
          comment?: string | null
          created_at?: string
          kind?: string
          restored_from?: number | null
          rules?: NonNullable<Json>
          tag_rules?: Json | null
          version?: number
        }
        Relationships: []
      }
      page_stage_visit_history: {
        Row: {
          stage: string
          version: number
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          stage: string
          version: number
          visit_id: string
        }
        Update: {
          stage?: string
          version?: number
          visit_id?: string
        }
        Relationships: []
      }
      page_tag_rule_drafts: {
        Row: {
          active: boolean
          comment: string | null
          created_at: string
          id: string
          pattern: string
          tags: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          comment?: string | null
          created_at?: string
          id?: string
          pattern: string
          tags: string[]
          updated_at?: string
        }
        Update: {
          active?: boolean
          comment?: string | null
          created_at?: string
          id?: string
          pattern?: string
          tags?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      page_tag_rules: {
        Row: {
          active: boolean
          comment: string | null
          created_at: string
          id: string
          pattern: string
          tags: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          comment?: string | null
          created_at?: string
          id?: string
          pattern: string
          tags: string[]
          updated_at?: string
        }
        Update: {
          active?: boolean
          comment?: string | null
          created_at?: string
          id?: string
          pattern?: string
          tags?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      partner_ai_knowledge: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          matching_profile: NonNullable<Json>
          notes: string | null
          partner_id: string
          raw_content: string | null
          source_version: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          matching_profile?: NonNullable<Json>
          notes?: string | null
          partner_id: string
          raw_content?: string | null
          source_version?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          matching_profile?: NonNullable<Json>
          notes?: string | null
          partner_id?: string
          raw_content?: string | null
          source_version?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_ai_knowledge_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_ai_knowledge_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_ai_knowledge_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_ai_knowledge_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_ai_knowledge_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_assignment_profiles: {
        Row: {
          created_at: string
          delivery_modes: string[]
          experience_summary: string
          guide_slug: string
          heading: string
          id: string
          industries: string[]
          internal_notes: string | null
          last_reviewed_at: string | null
          onsite_cities: string[]
          partner_id: string
          products: string[]
          regions: string[]
          remote_available: boolean
          status: string
          typical_assignments: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivery_modes?: string[]
          experience_summary: string
          guide_slug: string
          heading: string
          id?: string
          industries?: string[]
          internal_notes?: string | null
          last_reviewed_at?: string | null
          onsite_cities?: string[]
          partner_id: string
          products?: string[]
          regions?: string[]
          remote_available?: boolean
          status?: string
          typical_assignments?: string[]
          updated_at?: string
        }
        Update: {
          created_at?: string
          delivery_modes?: string[]
          experience_summary?: string
          guide_slug?: string
          heading?: string
          id?: string
          industries?: string[]
          internal_notes?: string | null
          last_reviewed_at?: string | null
          onsite_cities?: string[]
          partner_id?: string
          products?: string[]
          regions?: string[]
          remote_available?: boolean
          status?: string
          typical_assignments?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_assignment_profiles_guide_slug_fkey"
            columns: ["guide_slug"]
            isOneToOne: false
            referencedRelation: "competence_guides"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "partner_assignment_profiles_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_assignment_profiles_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_assignment_profiles_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_assignment_profiles_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_assignment_profiles_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_bc_attributes: {
        Row: {
          attribute_type: string
          created_at: string
          editorial_note: string | null
          id: string
          is_published: boolean
          profile_id: string
          source_url: string | null
          updated_at: string
          value_key: string
          verification_status: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          attribute_type: string
          created_at?: string
          editorial_note?: string | null
          id?: string
          is_published?: boolean
          profile_id: string
          source_url?: string | null
          updated_at?: string
          value_key: string
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          attribute_type?: string
          created_at?: string
          editorial_note?: string | null
          id?: string
          is_published?: boolean
          profile_id?: string
          source_url?: string | null
          updated_at?: string
          value_key?: string
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_bc_attributes_attribute_type_value_key_fkey"
            columns: ["attribute_type", "value_key"]
            isOneToOne: false
            referencedRelation: "bc_attribute_options"
            referencedColumns: ["attribute_type", "value_key"]
          },
          {
            foreignKeyName: "partner_bc_attributes_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "partner_product_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_certifications: {
        Row: {
          created_at: string
          id: string
          is_published: boolean
          issuer: string | null
          name: string
          partner_id: string
          product_id: string | null
          source_url: string | null
          updated_at: string
          valid_from: string | null
          valid_to: string | null
          verification_status: string
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_published?: boolean
          issuer?: string | null
          name: string
          partner_id: string
          product_id?: string | null
          source_url?: string | null
          updated_at?: string
          valid_from?: string | null
          valid_to?: string | null
          verification_status?: string
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_published?: boolean
          issuer?: string | null
          name?: string
          partner_id?: string
          product_id?: string | null
          source_url?: string | null
          updated_at?: string
          valid_from?: string | null
          valid_to?: string | null
          verification_status?: string
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_certifications_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_certifications_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_certifications_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_certifications_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_certifications_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_certifications_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_clicks: {
        Row: {
          clicked_at: string
          id: string
          ip_address_anonymized: string | null
          page_source: string | null
          partner_name: string
          partner_website: string
          referrer: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          clicked_at?: string
          id?: string
          ip_address_anonymized?: string | null
          page_source?: string | null
          partner_name: string
          partner_website: string
          referrer?: string | null
          user_agent?: string | null
        }
        Update: {
          clicked_at?: string
          id?: string
          ip_address_anonymized?: string | null
          page_source?: string | null
          partner_name?: string
          partner_website?: string
          referrer?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      partner_engagement_events: {
        Row: {
          card_type: string | null
          event_level: number
          event_name: string
          id: string
          intent_track: string | null
          ip_anonymized: string | null
          metadata: NonNullable<Json>
          occurred_at: string
          page_path: string | null
          partner_id: string | null
          partner_slug: string
          product_area: string | null
          session_id: string | null
          user_agent: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          card_type?: string | null
          event_level?: number
          event_name: string
          id?: string
          intent_track?: string | null
          ip_anonymized?: string | null
          metadata?: NonNullable<Json>
          occurred_at?: string
          page_path?: string | null
          partner_id?: string | null
          partner_slug: string
          product_area?: string | null
          session_id?: string | null
          user_agent?: string | null
          visitor_id?: string | null
        }
        Update: {
          card_type?: string | null
          event_level?: number
          event_name?: string
          id?: string
          intent_track?: string | null
          ip_anonymized?: string | null
          metadata?: NonNullable<Json>
          occurred_at?: string
          page_path?: string | null
          partner_id?: string | null
          partner_slug?: string
          product_area?: string | null
          session_id?: string | null
          user_agent?: string | null
          visitor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_event_tokens: {
        Row: {
          created_at: string
          id: string
          last_accessed_at: string | null
          partner_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_accessed_at?: string | null
          partner_id: string
          token?: string
        }
        Update: {
          created_at?: string
          id?: string
          last_accessed_at?: string | null
          partner_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_event_tokens_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: true
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_event_tokens_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: true
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_event_tokens_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: true
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_event_tokens_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: true
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_event_tokens_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: true
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_events: {
        Row: {
          admin_notes: string | null
          created_at: string
          description: string | null
          end_time: string | null
          event_date: string
          event_link: string | null
          event_time: string | null
          id: string
          image_url: string | null
          is_online: boolean
          location: string | null
          partner_id: string | null
          recording_available: boolean
          recording_url: string | null
          registration_deadline: string | null
          registration_link: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          created_at?: string
          description?: string | null
          end_time?: string | null
          event_date: string
          event_link?: string | null
          event_time?: string | null
          id?: string
          image_url?: string | null
          is_online?: boolean
          location?: string | null
          partner_id?: string | null
          recording_available?: boolean
          recording_url?: string | null
          registration_deadline?: string | null
          registration_link?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          description?: string | null
          end_time?: string | null
          event_date?: string
          event_link?: string | null
          event_time?: string | null
          id?: string
          image_url?: string | null
          is_online?: boolean
          location?: string | null
          partner_id?: string | null
          recording_available?: boolean
          recording_url?: string | null
          registration_deadline?: string | null
          registration_link?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_feeds: {
        Row: {
          created_at: string
          default_news_type: string
          default_product_areas: string[]
          feed_type: string
          feed_url: string
          id: string
          is_active: boolean
          items_imported: number
          last_error: string | null
          last_fetched_at: string | null
          last_success_at: string | null
          partner_id: string | null
          source_org: string
          source_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_news_type?: string
          default_product_areas?: string[]
          feed_type?: string
          feed_url: string
          id?: string
          is_active?: boolean
          items_imported?: number
          last_error?: string | null
          last_fetched_at?: string | null
          last_success_at?: string | null
          partner_id?: string | null
          source_org?: string
          source_type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_news_type?: string
          default_product_areas?: string[]
          feed_type?: string
          feed_url?: string
          id?: string
          is_active?: boolean
          items_imported?: number
          last_error?: string | null
          last_fetched_at?: string | null
          last_success_at?: string | null
          partner_id?: string | null
          source_org?: string
          source_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_feeds_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_feeds_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_feeds_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_feeds_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_feeds_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_filter_events: {
        Row: {
          dimension: string
          id: string
          kind: string
          occurred_at: string
          page_path: string
          site: string
          value: string
        }
        ComputedFields: never
        Insert: {
          dimension: string
          id?: string
          kind: string
          occurred_at?: string
          page_path: string
          site?: string
          value: string
        }
        Update: {
          dimension?: string
          id?: string
          kind?: string
          occurred_at?: string
          page_path?: string
          site?: string
          value?: string
        }
        Relationships: []
      }
      partner_filter_exposures: {
        Row: {
          filter_context: NonNullable<Json>
          id: string
          ip_anonymized: string | null
          page_path: string
          partner_id: string | null
          partner_slug: string
          session_id: string | null
          user_agent: string | null
          viewed_at: string
        }
        ComputedFields: never
        Insert: {
          filter_context?: NonNullable<Json>
          id?: string
          ip_anonymized?: string | null
          page_path: string
          partner_id?: string | null
          partner_slug: string
          session_id?: string | null
          user_agent?: string | null
          viewed_at?: string
        }
        Update: {
          filter_context?: NonNullable<Json>
          id?: string
          ip_anonymized?: string | null
          page_path?: string
          partner_id?: string | null
          partner_slug?: string
          session_id?: string | null
          user_agent?: string | null
          viewed_at?: string
        }
        Relationships: []
      }
      partner_industry_solutions: {
        Row: {
          created_at: string
          description: string | null
          editorial_verified: boolean
          id: string
          industries: string[]
          is_published: boolean
          name: string
          partner_verified: boolean
          profile_id: string
          solution_type: string
          source_url: string | null
          updated_at: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          editorial_verified?: boolean
          id?: string
          industries?: string[]
          is_published?: boolean
          name: string
          partner_verified?: boolean
          profile_id: string
          solution_type?: string
          source_url?: string | null
          updated_at?: string
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          editorial_verified?: boolean
          id?: string
          industries?: string[]
          is_published?: boolean
          name?: string
          partner_verified?: boolean
          profile_id?: string
          solution_type?: string
          source_url?: string | null
          updated_at?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_industry_solutions_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "partner_product_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_introductions: {
        Row: {
          admin_notes: string | null
          business_outcome: string | null
          business_status: string
          case_id: string
          commercial_model: string
          consent_at: string | null
          consent_given: boolean
          consent_note: string | null
          consent_scope: string[]
          created_at: string
          estimated_project_size: string | null
          id: string
          introduced_at: string | null
          next_step: string | null
          origin: string
          outcome_at: string | null
          partner_name: string | null
          partner_response: string
          partner_response_at: string | null
          partner_slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          business_outcome?: string | null
          business_status?: string
          case_id: string
          commercial_model?: string
          consent_at?: string | null
          consent_given?: boolean
          consent_note?: string | null
          consent_scope?: string[]
          created_at?: string
          estimated_project_size?: string | null
          id?: string
          introduced_at?: string | null
          next_step?: string | null
          origin?: string
          outcome_at?: string | null
          partner_name?: string | null
          partner_response?: string
          partner_response_at?: string | null
          partner_slug: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          business_outcome?: string | null
          business_status?: string
          case_id?: string
          commercial_model?: string
          consent_at?: string | null
          consent_given?: boolean
          consent_note?: string | null
          consent_scope?: string[]
          created_at?: string
          estimated_project_size?: string | null
          id?: string
          introduced_at?: string | null
          next_step?: string | null
          origin?: string
          outcome_at?: string | null
          partner_name?: string | null
          partner_response?: string
          partner_response_at?: string | null
          partner_slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_introductions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "advisory_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_invitations: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          id: string
          partner_id: string | null
          partner_name: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_at: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          partner_id?: string | null
          partner_name: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string | null
          token?: string
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          partner_id?: string | null
          partner_name?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_invitations_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_invitations_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_invitations_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_invitations_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_invitations_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_news: {
        Row: {
          created_at: string
          editorial_title: string
          event_date: string | null
          id: string
          image_url: string | null
          industry: string | null
          ingest_method: string
          ingress: string | null
          is_featured: boolean
          news_date: string
          news_type: string
          partner_id: string | null
          product_area: string
          product_areas: string[]
          published_at: string | null
          show_on_home: boolean
          show_on_partner_profile: boolean
          show_on_product_page: boolean
          source_feed_id: string | null
          source_guid: string | null
          source_org: string
          source_type: string
          source_url: string
          status: string
          summary: string
          updated_at: string
          verbatim: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          editorial_title: string
          event_date?: string | null
          id?: string
          image_url?: string | null
          industry?: string | null
          ingest_method?: string
          ingress?: string | null
          is_featured?: boolean
          news_date?: string
          news_type?: string
          partner_id?: string | null
          product_area?: string
          product_areas?: string[]
          published_at?: string | null
          show_on_home?: boolean
          show_on_partner_profile?: boolean
          show_on_product_page?: boolean
          source_feed_id?: string | null
          source_guid?: string | null
          source_org?: string
          source_type?: string
          source_url: string
          status?: string
          summary: string
          updated_at?: string
          verbatim?: boolean
        }
        Update: {
          created_at?: string
          editorial_title?: string
          event_date?: string | null
          id?: string
          image_url?: string | null
          industry?: string | null
          ingest_method?: string
          ingress?: string | null
          is_featured?: boolean
          news_date?: string
          news_type?: string
          partner_id?: string | null
          product_area?: string
          product_areas?: string[]
          published_at?: string | null
          show_on_home?: boolean
          show_on_partner_profile?: boolean
          show_on_product_page?: boolean
          source_feed_id?: string | null
          source_guid?: string | null
          source_org?: string
          source_type?: string
          source_url?: string
          status?: string
          summary?: string
          updated_at?: string
          verbatim?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "partner_news_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_news_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_news_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_news_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_news_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_news_source_feed_id_fkey"
            columns: ["source_feed_id"]
            isOneToOne: false
            referencedRelation: "partner_feeds"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_performance_reports: {
        Row: {
          admin_comment: string | null
          approved_at: string | null
          created_at: string
          id: string
          metrics: NonNullable<Json>
          partner_id: string | null
          partner_name: string
          partner_slug: string
          period_month: string
          recipient_email: string | null
          recommendations: NonNullable<Json>
          sent_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_comment?: string | null
          approved_at?: string | null
          created_at?: string
          id?: string
          metrics?: NonNullable<Json>
          partner_id?: string | null
          partner_name: string
          partner_slug: string
          period_month: string
          recipient_email?: string | null
          recommendations?: NonNullable<Json>
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          admin_comment?: string | null
          approved_at?: string | null
          created_at?: string
          id?: string
          metrics?: NonNullable<Json>
          partner_id?: string | null
          partner_name?: string
          partner_slug?: string
          period_month?: string
          recipient_email?: string | null
          recommendations?: NonNullable<Json>
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_performance_reports_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_performance_reports_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_performance_reports_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_performance_reports_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_performance_reports_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_product_attributes: {
        Row: {
          created_at: string
          editorial_note: string | null
          id: string
          is_published: boolean
          legacy_bc_attribute_id: string | null
          level: string | null
          partner_product_profile_id: string
          product_attribute_option_id: string
          source_type: string | null
          source_url: string | null
          updated_at: string
          verification_status: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          editorial_note?: string | null
          id?: string
          is_published?: boolean
          legacy_bc_attribute_id?: string | null
          level?: string | null
          partner_product_profile_id: string
          product_attribute_option_id: string
          source_type?: string | null
          source_url?: string | null
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          editorial_note?: string | null
          id?: string
          is_published?: boolean
          legacy_bc_attribute_id?: string | null
          level?: string | null
          partner_product_profile_id?: string
          product_attribute_option_id?: string
          source_type?: string | null
          source_url?: string | null
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_product_attributes_partner_product_profile_id_fkey"
            columns: ["partner_product_profile_id"]
            isOneToOne: false
            referencedRelation: "partner_product_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_product_attributes_product_attribute_option_id_fkey"
            columns: ["product_attribute_option_id"]
            isOneToOne: false
            referencedRelation: "product_attribute_options"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_product_capabilities: {
        Row: {
          capability_product_id: string
          created_at: string
          editorial_note: string | null
          id: string
          is_published: boolean
          partner_product_profile_id: string
          source_type: string | null
          source_url: string | null
          updated_at: string
          verification_status: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          capability_product_id: string
          created_at?: string
          editorial_note?: string | null
          id?: string
          is_published?: boolean
          partner_product_profile_id: string
          source_type?: string | null
          source_url?: string | null
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          capability_product_id?: string
          created_at?: string
          editorial_note?: string | null
          id?: string
          is_published?: boolean
          partner_product_profile_id?: string
          source_type?: string | null
          source_url?: string | null
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_product_capabilities_capability_product_id_fkey"
            columns: ["capability_product_id"]
            isOneToOne: false
            referencedRelation: "product_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_product_capabilities_partner_product_profile_id_fkey"
            columns: ["partner_product_profile_id"]
            isOneToOne: false
            referencedRelation: "partner_product_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_product_profiles: {
        Row: {
          created_at: string
          field_meta: NonNullable<Json>
          fixed_price_start: boolean
          fixed_price_start_name: string | null
          fixed_price_start_url: string | null
          id: string
          is_primary: boolean
          is_published: boolean
          partner_id: string
          product_id: string
          source_url: string | null
          status: string
          summary: string | null
          support_level: string | null
          updated_at: string
          verification_status: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          field_meta?: NonNullable<Json>
          fixed_price_start?: boolean
          fixed_price_start_name?: string | null
          fixed_price_start_url?: string | null
          id?: string
          is_primary?: boolean
          is_published?: boolean
          partner_id: string
          product_id: string
          source_url?: string | null
          status?: string
          summary?: string | null
          support_level?: string | null
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          field_meta?: NonNullable<Json>
          fixed_price_start?: boolean
          fixed_price_start_name?: string | null
          fixed_price_start_url?: string | null
          id?: string
          is_primary?: boolean
          is_published?: boolean
          partner_id?: string
          product_id?: string
          source_url?: string | null
          status?: string
          summary?: string | null
          support_level?: string | null
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_product_profiles_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_product_profiles_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_product_profiles_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_product_profiles_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_product_profiles_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_product_profiles_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_profile_designs: {
        Row: {
          draft: NonNullable<Json>
          partner_slug: string
          published: Json | null
          published_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          draft: NonNullable<Json>
          partner_slug: string
          published?: Json | null
          published_at?: string | null
          updated_at?: string
        }
        Update: {
          draft?: NonNullable<Json>
          partner_slug?: string
          published?: Json | null
          published_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      partner_profile_views: {
        Row: {
          id: string
          ip_address_anonymized: string | null
          page_source: string | null
          partner_id: string | null
          partner_slug: string
          referrer: string | null
          user_agent: string | null
          view_type: string
          viewed_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          ip_address_anonymized?: string | null
          page_source?: string | null
          partner_id?: string | null
          partner_slug: string
          referrer?: string | null
          user_agent?: string | null
          view_type: string
          viewed_at?: string
        }
        Update: {
          id?: string
          ip_address_anonymized?: string | null
          page_source?: string | null
          partner_id?: string | null
          partner_slug?: string
          referrer?: string | null
          user_agent?: string | null
          view_type?: string
          viewed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_profile_views_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_profile_views_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_profile_views_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_profile_views_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_profile_views_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_program_orders: {
        Row: {
          accepted_at: string
          company: string
          contact_name: string
          created_at: string
          email: string
          id: string
          invoice_address: string
          invoice_email: string
          organization_number: string
          price_ex_vat: number
          request_id: string
          selection: NonNullable<Json>
          terms_snapshot: NonNullable<Json>
          terms_version: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          company: string
          contact_name: string
          created_at?: string
          email: string
          id?: string
          invoice_address: string
          invoice_email: string
          organization_number: string
          price_ex_vat: number
          request_id: string
          selection: NonNullable<Json>
          terms_snapshot: NonNullable<Json>
          terms_version: string
        }
        Update: {
          accepted_at?: string
          company?: string
          contact_name?: string
          created_at?: string
          email?: string
          id?: string
          invoice_address?: string
          invoice_email?: string
          organization_number?: string
          price_ex_vat?: number
          request_id?: string
          selection?: NonNullable<Json>
          terms_snapshot?: NonNullable<Json>
          terms_version?: string
        }
        Relationships: []
      }
      partner_public_insights: {
        Row: {
          articles_count: number
          case_studies_count: number
          created_at: string
          generated_market_profile: string | null
          id: string
          last_updated: string
          latest_content: NonNullable<Json>
          observed_industries: string[]
          observed_products: string[]
          observed_topics: string[]
          partner_id: string
          updated_at: string
          webinars_count: number
        }
        ComputedFields: never
        Insert: {
          articles_count?: number
          case_studies_count?: number
          created_at?: string
          generated_market_profile?: string | null
          id?: string
          last_updated?: string
          latest_content?: NonNullable<Json>
          observed_industries?: string[]
          observed_products?: string[]
          observed_topics?: string[]
          partner_id: string
          updated_at?: string
          webinars_count?: number
        }
        Update: {
          articles_count?: number
          case_studies_count?: number
          created_at?: string
          generated_market_profile?: string | null
          id?: string
          last_updated?: string
          latest_content?: NonNullable<Json>
          observed_industries?: string[]
          observed_products?: string[]
          observed_topics?: string[]
          partner_id?: string
          updated_at?: string
          webinars_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "partner_public_insights_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: true
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_public_insights_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: true
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_public_insights_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: true
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_public_insights_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: true
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_public_insights_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: true
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_report_drafts: {
        Row: {
          companies: NonNullable<Json>
          created_at: string
          error_message: string | null
          excluded_organisation_uuids: string[]
          id: string
          intro_text: string | null
          partner_id: string | null
          partner_name: string
          partner_slug: string
          period_end: string
          period_start: string
          recipient_email: string | null
          sent_at: string | null
          stats: NonNullable<Json>
          status: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          companies?: NonNullable<Json>
          created_at?: string
          error_message?: string | null
          excluded_organisation_uuids?: string[]
          id?: string
          intro_text?: string | null
          partner_id?: string | null
          partner_name: string
          partner_slug: string
          period_end: string
          period_start: string
          recipient_email?: string | null
          sent_at?: string | null
          stats?: NonNullable<Json>
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          companies?: NonNullable<Json>
          created_at?: string
          error_message?: string | null
          excluded_organisation_uuids?: string[]
          id?: string
          intro_text?: string | null
          partner_id?: string | null
          partner_name?: string
          partner_slug?: string
          period_end?: string
          period_start?: string
          recipient_email?: string | null
          sent_at?: string | null
          stats?: NonNullable<Json>
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      partner_report_monthly: {
        Row: {
          computed_at: string
          id: string
          metrics: NonNullable<Json>
          partner_id: string | null
          partner_name: string
          partner_slug: string
          period_month: string
        }
        ComputedFields: never
        Insert: {
          computed_at?: string
          id?: string
          metrics?: NonNullable<Json>
          partner_id?: string | null
          partner_name?: string
          partner_slug: string
          period_month: string
        }
        Update: {
          computed_at?: string
          id?: string
          metrics?: NonNullable<Json>
          partner_id?: string | null
          partner_name?: string
          partner_slug?: string
          period_month?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_report_monthly_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_report_monthly_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_report_monthly_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_report_monthly_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_report_monthly_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_review_changes: {
        Row: {
          change_type: string
          created_at: string
          dimension_key: string
          editor_note: string | null
          id: string
          new_value: string | null
          partner_id: string
          previous_value: string | null
          profile_id: string | null
          reviewed_at: string | null
          source: string
          status: string
          updated_at: string
          value_key: string
          value_label: string
        }
        ComputedFields: never
        Insert: {
          change_type: string
          created_at?: string
          dimension_key: string
          editor_note?: string | null
          id?: string
          new_value?: string | null
          partner_id: string
          previous_value?: string | null
          profile_id?: string | null
          reviewed_at?: string | null
          source?: string
          status?: string
          updated_at?: string
          value_key: string
          value_label: string
        }
        Update: {
          change_type?: string
          created_at?: string
          dimension_key?: string
          editor_note?: string | null
          id?: string
          new_value?: string | null
          partner_id?: string
          previous_value?: string | null
          profile_id?: string | null
          reviewed_at?: string | null
          source?: string
          status?: string
          updated_at?: string
          value_key?: string
          value_label?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_review_changes_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_review_changes_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_review_changes_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_review_changes_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_review_changes_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_review_changes_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "partner_product_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_site_month_stats: {
        Row: {
          card_views: number
          comparisons: number
          imported_at: string
          listings: number
          month: string
          partner_slug: string
          profile_views: number
          site: string
          web_clicks: number
        }
        ComputedFields: never
        Insert: {
          card_views?: number
          comparisons?: number
          imported_at?: string
          listings?: number
          month: string
          partner_slug: string
          profile_views?: number
          site: string
          web_clicks?: number
        }
        Update: {
          card_views?: number
          comparisons?: number
          imported_at?: string
          listings?: number
          month?: string
          partner_slug?: string
          profile_views?: number
          site?: string
          web_clicks?: number
        }
        Relationships: []
      }
      partner_submissions: {
        Row: {
          address: string | null
          ai_profile: NonNullable<Json>
          applications: string[] | null
          contact_person: string | null
          contact_photo_url: string | null
          delivery_profile: Json | null
          description: string | null
          email: string | null
          extended_competency_input: NonNullable<Json>
          geography: string[] | null
          id: string
          implementations_done: string | null
          implementations_per_app: NonNullable<Json>
          industries: string[] | null
          industry_apps: Json | null
          invitation_id: string
          key_differentiators: string[]
          key_differentiators_source: string
          logo_url: string | null
          name: string
          not_a_fit: string[] | null
          notes: string | null
          office_cities: string[] | null
          partner_id: string | null
          phone: string | null
          platform_capabilities: string[] | null
          positioning_statement: string | null
          product_filters: Json | null
          product_profiles: NonNullable<Json>
          secondary_industries: string[] | null
          submitted_at: string
          team_size_per_app: NonNullable<Json>
          team_size_sweden: string | null
          website: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          ai_profile?: NonNullable<Json>
          applications?: string[] | null
          contact_person?: string | null
          contact_photo_url?: string | null
          delivery_profile?: Json | null
          description?: string | null
          email?: string | null
          extended_competency_input?: NonNullable<Json>
          geography?: string[] | null
          id?: string
          implementations_done?: string | null
          implementations_per_app?: NonNullable<Json>
          industries?: string[] | null
          industry_apps?: Json | null
          invitation_id: string
          key_differentiators?: string[]
          key_differentiators_source?: string
          logo_url?: string | null
          name: string
          not_a_fit?: string[] | null
          notes?: string | null
          office_cities?: string[] | null
          partner_id?: string | null
          phone?: string | null
          platform_capabilities?: string[] | null
          positioning_statement?: string | null
          product_filters?: Json | null
          product_profiles?: NonNullable<Json>
          secondary_industries?: string[] | null
          submitted_at?: string
          team_size_per_app?: NonNullable<Json>
          team_size_sweden?: string | null
          website: string
        }
        Update: {
          address?: string | null
          ai_profile?: NonNullable<Json>
          applications?: string[] | null
          contact_person?: string | null
          contact_photo_url?: string | null
          delivery_profile?: Json | null
          description?: string | null
          email?: string | null
          extended_competency_input?: NonNullable<Json>
          geography?: string[] | null
          id?: string
          implementations_done?: string | null
          implementations_per_app?: NonNullable<Json>
          industries?: string[] | null
          industry_apps?: Json | null
          invitation_id?: string
          key_differentiators?: string[]
          key_differentiators_source?: string
          logo_url?: string | null
          name?: string
          not_a_fit?: string[] | null
          notes?: string | null
          office_cities?: string[] | null
          partner_id?: string | null
          phone?: string | null
          platform_capabilities?: string[] | null
          positioning_statement?: string | null
          product_filters?: Json | null
          product_profiles?: NonNullable<Json>
          secondary_industries?: string[] | null
          submitted_at?: string
          team_size_per_app?: NonNullable<Json>
          team_size_sweden?: string | null
          website?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_submissions_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "partner_invitations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_submissions_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_submissions_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_submissions_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_submissions_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_submissions_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_tracking_events: {
        Row: {
          created_at: string
          event_name: string
          id: string
          metadata: Json | null
          page_path: string | null
          partner_slug: string | null
          product_area: string | null
          session_id: string | null
          source_site: string
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_name: string
          id?: string
          metadata?: Json | null
          page_path?: string | null
          partner_slug?: string | null
          product_area?: string | null
          session_id?: string | null
          source_site?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          created_at?: string
          event_name?: string
          id?: string
          metadata?: Json | null
          page_path?: string | null
          partner_slug?: string | null
          product_area?: string | null
          session_id?: string | null
          source_site?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: []
      }
      partners: {
        Row: {
          activation_date: string | null
          address: string | null
          admin_contact_email: string | null
          admin_contact_name: string | null
          admin_notes: string | null
          agreement_notes: string | null
          agreement_signed: boolean
          agreement_signed_at: string | null
          ai_profile: NonNullable<Json>
          ai_summary: string | null
          ai_summary_full: string | null
          ai_summary_generated_at: string | null
          ai_tags: string[]
          annual_end_date: string | null
          annual_fee: number | null
          annual_start_date: string | null
          applications: string[] | null
          best_fit_for: string[]
          billing_interval: string
          cancellation_date: string | null
          contact_person: string | null
          contact_photo_url: string | null
          content_i18n: NonNullable<Json>
          created_at: string
          customer_examples: string[] | null
          delivery_profile: Json | null
          description: string | null
          description_ai_generated: boolean | null
          description_generated_at: string | null
          discount_percent: number
          email: string | null
          extended_competencies: NonNullable<Json>
          extended_competency_evidence: NonNullable<Json>
          extended_competency_input: NonNullable<Json>
          extended_content: string | null
          extended_content_updated_at: string | null
          extended_summary: string | null
          finders_fee_notes: string | null
          finders_fee_signed_at: string | null
          geography: string[] | null
          has_finders_fee: boolean
          hide_basic_card: boolean
          id: string
          implementations_done: string | null
          implementations_per_app: NonNullable<Json>
          industries: string[] | null
          industry_apps: Json | null
          industry_pitches: NonNullable<Json>
          information_status: string
          information_verified_at: string | null
          invoice_contact: string | null
          invoice_email: string | null
          is_featured: boolean | null
          key_differentiators: string[]
          key_differentiators_source: string
          legal_name: string | null
          logo_dark_bg: boolean
          logo_url: string | null
          map_url: string | null
          monthly_fee: number | null
          name: string
          nordic_offices: NonNullable<Json>
          not_a_fit: string[] | null
          observed_company_sizes: NonNullable<Json>
          observed_delivery_geo: NonNullable<Json>
          observed_industries: NonNullable<Json>
          observed_locations: string[]
          observed_products: NonNullable<Json>
          observed_revenue: NonNullable<Json>
          observed_updated_at: string | null
          office_cities: string[] | null
          org_number: string | null
          partner_size_tier: number | null
          partner_size_tier_needs_review: boolean
          partner_updated_at: string | null
          phone: string | null
          platform_capabilities: string[] | null
          positioning_statement: string | null
          product_filters: Json | null
          product_profiles: NonNullable<Json>
          profile_level: string
          public_focus_tags: string[]
          public_profile_sources: string[]
          public_profile_summary: string | null
          public_profile_updated_at: string | null
          public_topics_12m: string[]
          publish_d365guide: boolean | null
          published_at: string | null
          related_party: boolean
          secondary_industries: string[] | null
          slug: string
          source_document_filename: string | null
          source_document_mime: string | null
          source_document_text: string | null
          source_document_updated_at: string | null
          source_document_url: string | null
          team_size_per_app: NonNullable<Json>
          team_size_sweden: string | null
          updated_at: string
          website: string
          youtube_video_id: string | null
        }
        ComputedFields: never
        Insert: {
          activation_date?: string | null
          address?: string | null
          admin_contact_email?: string | null
          admin_contact_name?: string | null
          admin_notes?: string | null
          agreement_notes?: string | null
          agreement_signed?: boolean
          agreement_signed_at?: string | null
          ai_profile?: NonNullable<Json>
          ai_summary?: string | null
          ai_summary_full?: string | null
          ai_summary_generated_at?: string | null
          ai_tags?: string[]
          annual_end_date?: string | null
          annual_fee?: number | null
          annual_start_date?: string | null
          applications?: string[] | null
          best_fit_for?: string[]
          billing_interval?: string
          cancellation_date?: string | null
          contact_person?: string | null
          contact_photo_url?: string | null
          content_i18n?: NonNullable<Json>
          created_at?: string
          customer_examples?: string[] | null
          delivery_profile?: Json | null
          description?: string | null
          description_ai_generated?: boolean | null
          description_generated_at?: string | null
          discount_percent?: number
          email?: string | null
          extended_competencies?: NonNullable<Json>
          extended_competency_evidence?: NonNullable<Json>
          extended_competency_input?: NonNullable<Json>
          extended_content?: string | null
          extended_content_updated_at?: string | null
          extended_summary?: string | null
          finders_fee_notes?: string | null
          finders_fee_signed_at?: string | null
          geography?: string[] | null
          has_finders_fee?: boolean
          hide_basic_card?: boolean
          id?: string
          implementations_done?: string | null
          implementations_per_app?: NonNullable<Json>
          industries?: string[] | null
          industry_apps?: Json | null
          industry_pitches?: NonNullable<Json>
          information_status?: string
          information_verified_at?: string | null
          invoice_contact?: string | null
          invoice_email?: string | null
          is_featured?: boolean | null
          key_differentiators?: string[]
          key_differentiators_source?: string
          legal_name?: string | null
          logo_dark_bg?: boolean
          logo_url?: string | null
          map_url?: string | null
          monthly_fee?: number | null
          name: string
          nordic_offices?: NonNullable<Json>
          not_a_fit?: string[] | null
          observed_company_sizes?: NonNullable<Json>
          observed_delivery_geo?: NonNullable<Json>
          observed_industries?: NonNullable<Json>
          observed_locations?: string[]
          observed_products?: NonNullable<Json>
          observed_revenue?: NonNullable<Json>
          observed_updated_at?: string | null
          office_cities?: string[] | null
          org_number?: string | null
          partner_size_tier?: number | null
          partner_size_tier_needs_review?: boolean
          partner_updated_at?: string | null
          phone?: string | null
          platform_capabilities?: string[] | null
          positioning_statement?: string | null
          product_filters?: Json | null
          product_profiles?: NonNullable<Json>
          profile_level?: string
          public_focus_tags?: string[]
          public_profile_sources?: string[]
          public_profile_summary?: string | null
          public_profile_updated_at?: string | null
          public_topics_12m?: string[]
          publish_d365guide?: boolean | null
          published_at?: string | null
          related_party?: boolean
          secondary_industries?: string[] | null
          slug: string
          source_document_filename?: string | null
          source_document_mime?: string | null
          source_document_text?: string | null
          source_document_updated_at?: string | null
          source_document_url?: string | null
          team_size_per_app?: NonNullable<Json>
          team_size_sweden?: string | null
          updated_at?: string
          website: string
          youtube_video_id?: string | null
        }
        Update: {
          activation_date?: string | null
          address?: string | null
          admin_contact_email?: string | null
          admin_contact_name?: string | null
          admin_notes?: string | null
          agreement_notes?: string | null
          agreement_signed?: boolean
          agreement_signed_at?: string | null
          ai_profile?: NonNullable<Json>
          ai_summary?: string | null
          ai_summary_full?: string | null
          ai_summary_generated_at?: string | null
          ai_tags?: string[]
          annual_end_date?: string | null
          annual_fee?: number | null
          annual_start_date?: string | null
          applications?: string[] | null
          best_fit_for?: string[]
          billing_interval?: string
          cancellation_date?: string | null
          contact_person?: string | null
          contact_photo_url?: string | null
          content_i18n?: NonNullable<Json>
          created_at?: string
          customer_examples?: string[] | null
          delivery_profile?: Json | null
          description?: string | null
          description_ai_generated?: boolean | null
          description_generated_at?: string | null
          discount_percent?: number
          email?: string | null
          extended_competencies?: NonNullable<Json>
          extended_competency_evidence?: NonNullable<Json>
          extended_competency_input?: NonNullable<Json>
          extended_content?: string | null
          extended_content_updated_at?: string | null
          extended_summary?: string | null
          finders_fee_notes?: string | null
          finders_fee_signed_at?: string | null
          geography?: string[] | null
          has_finders_fee?: boolean
          hide_basic_card?: boolean
          id?: string
          implementations_done?: string | null
          implementations_per_app?: NonNullable<Json>
          industries?: string[] | null
          industry_apps?: Json | null
          industry_pitches?: NonNullable<Json>
          information_status?: string
          information_verified_at?: string | null
          invoice_contact?: string | null
          invoice_email?: string | null
          is_featured?: boolean | null
          key_differentiators?: string[]
          key_differentiators_source?: string
          legal_name?: string | null
          logo_dark_bg?: boolean
          logo_url?: string | null
          map_url?: string | null
          monthly_fee?: number | null
          name?: string
          nordic_offices?: NonNullable<Json>
          not_a_fit?: string[] | null
          observed_company_sizes?: NonNullable<Json>
          observed_delivery_geo?: NonNullable<Json>
          observed_industries?: NonNullable<Json>
          observed_locations?: string[]
          observed_products?: NonNullable<Json>
          observed_revenue?: NonNullable<Json>
          observed_updated_at?: string | null
          office_cities?: string[] | null
          org_number?: string | null
          partner_size_tier?: number | null
          partner_size_tier_needs_review?: boolean
          partner_updated_at?: string | null
          phone?: string | null
          platform_capabilities?: string[] | null
          positioning_statement?: string | null
          product_filters?: Json | null
          product_profiles?: NonNullable<Json>
          profile_level?: string
          public_focus_tags?: string[]
          public_profile_sources?: string[]
          public_profile_summary?: string | null
          public_profile_updated_at?: string | null
          public_topics_12m?: string[]
          publish_d365guide?: boolean | null
          published_at?: string | null
          related_party?: boolean
          secondary_industries?: string[] | null
          slug?: string
          source_document_filename?: string | null
          source_document_mime?: string | null
          source_document_text?: string | null
          source_document_updated_at?: string | null
          source_document_url?: string | null
          team_size_per_app?: NonNullable<Json>
          team_size_sweden?: string | null
          updated_at?: string
          website?: string
          youtube_video_id?: string | null
        }
        Relationships: []
      }
      product_attribute_options: {
        Row: {
          attribute_key: string
          created_at: string
          description: string | null
          dimension_key: string
          id: string
          is_active: boolean
          label: string
          product_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attribute_key: string
          created_at?: string
          description?: string | null
          dimension_key: string
          id?: string
          is_active?: boolean
          label: string
          product_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          attribute_key?: string
          created_at?: string
          description?: string | null
          dimension_key?: string
          id?: string
          is_active?: boolean
          label?: string
          product_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_attribute_options_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      product_catalog: {
        Row: {
          catalog_type: string
          category: string
          created_at: string
          display_group: string
          id: string
          is_active: boolean
          legacy_names: string[]
          name: string
          parent_product_id: string | null
          product_key: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          catalog_type: string
          category: string
          created_at?: string
          display_group: string
          id?: string
          is_active?: boolean
          legacy_names?: string[]
          name: string
          parent_product_id?: string | null
          product_key: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          catalog_type?: string
          category?: string
          created_at?: string
          display_group?: string
          id?: string
          is_active?: boolean
          legacy_names?: string[]
          name?: string
          parent_product_id?: string | null
          product_key?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_catalog_parent_product_id_fkey"
            columns: ["parent_product_id"]
            isOneToOne: false
            referencedRelation: "product_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      product_group_members: {
        Row: {
          group_id: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          product_id: string
        }
        Update: {
          group_id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "product_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_group_members_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      product_groups: {
        Row: {
          created_at: string
          group_key: string
          id: string
          is_active: boolean
          name: string
          purpose: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_key: string
          id?: string
          is_active?: boolean
          name: string
          purpose?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          group_key?: string
          id?: string
          is_active?: boolean
          name?: string
          purpose?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      product_prices: {
        Row: {
          category: string
          created_at: string
          id: string
          is_quote: boolean
          price_note: string | null
          price_sek: number | null
          price_unit: string
          product_key: string
          product_name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id?: string
          is_quote?: boolean
          price_note?: string | null
          price_sek?: number | null
          price_unit?: string
          product_key: string
          product_name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          is_quote?: boolean
          price_note?: string | null
          price_sek?: number | null
          price_unit?: string
          product_key?: string
          product_name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      register_companies: {
        Row: {
          created_at: string
          id: string
          is_isv: boolean
          is_partner: boolean
          isv_sales_status: string
          name: string
          note: string | null
          partner_sales_status: string
          partner_slug: string | null
          updated_at: string
          vendor_slug: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_isv?: boolean
          is_partner?: boolean
          isv_sales_status?: string
          name: string
          note?: string | null
          partner_sales_status?: string
          partner_slug?: string | null
          updated_at?: string
          vendor_slug?: string | null
          website?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_isv?: boolean
          is_partner?: boolean
          isv_sales_status?: string
          name?: string
          note?: string | null
          partner_sales_status?: string
          partner_slug?: string | null
          updated_at?: string
          vendor_slug?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "register_companies_partner_slug_fkey"
            columns: ["partner_slug"]
            isOneToOne: true
            referencedRelation: "assignment_profiles_public"
            referencedColumns: ["partner_slug"]
          },
          {
            foreignKeyName: "register_companies_partner_slug_fkey"
            columns: ["partner_slug"]
            isOneToOne: true
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_slug"]
          },
          {
            foreignKeyName: "register_companies_partner_slug_fkey"
            columns: ["partner_slug"]
            isOneToOne: true
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_slug"]
          },
          {
            foreignKeyName: "register_companies_partner_slug_fkey"
            columns: ["partner_slug"]
            isOneToOne: true
            referencedRelation: "partners"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "register_companies_partner_slug_fkey"
            columns: ["partner_slug"]
            isOneToOne: true
            referencedRelation: "partners_basic_public"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "register_companies_partner_slug_fkey"
            columns: ["partner_slug"]
            isOneToOne: true
            referencedRelation: "partners_mcp_v1"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "register_companies_partner_slug_fkey"
            columns: ["partner_slug"]
            isOneToOne: true
            referencedRelation: "partners_public"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "register_companies_vendor_slug_fkey"
            columns: ["vendor_slug"]
            isOneToOne: true
            referencedRelation: "isv_vendors"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "register_companies_vendor_slug_fkey"
            columns: ["vendor_slug"]
            isOneToOne: true
            referencedRelation: "isv_vendors_d365_public"
            referencedColumns: ["slug"]
          },
        ]
      }
      report_recipients: {
        Row: {
          contact_name: string | null
          created_at: string
          email: string
          id: string
          is_active: boolean
          partner_id: string | null
          partner_slug: string
          report_kind: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_name?: string | null
          created_at?: string
          email: string
          id?: string
          is_active?: boolean
          partner_id?: string | null
          partner_slug: string
          report_kind: string
          updated_at?: string
        }
        Update: {
          contact_name?: string | null
          created_at?: string
          email?: string
          id?: string
          is_active?: boolean
          partner_id?: string | null
          partner_slug?: string
          report_kind?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_recipients_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "report_recipients_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "report_recipients_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_recipients_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_recipients_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      result_summary_requests: {
        Row: {
          company: string | null
          confirmed_at: string | null
          consent_text: string | null
          created_at: string
          email: string
          expires_at: string
          follow_up: boolean
          id: string
          lines: NonNullable<Json>
          name: string | null
          newsletter_optin: boolean
          source_page: string | null
          token_hash: string
          tool: string
          tool_context: Json | null
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          confirmed_at?: string | null
          consent_text?: string | null
          created_at?: string
          email: string
          expires_at?: string
          follow_up?: boolean
          id?: string
          lines?: NonNullable<Json>
          name?: string | null
          newsletter_optin?: boolean
          source_page?: string | null
          token_hash: string
          tool: string
          tool_context?: Json | null
        }
        Update: {
          company?: string | null
          confirmed_at?: string | null
          consent_text?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          follow_up?: boolean
          id?: string
          lines?: NonNullable<Json>
          name?: string | null
          newsletter_optin?: boolean
          source_page?: string | null
          token_hash?: string
          tool?: string
          tool_context?: Json | null
        }
        Relationships: []
      }
      search_perf_daily: {
        Row: {
          clicks: number
          country: string
          day: string
          fetched_at: string
          group_tag: string
          id: number
          impressions: number
          page: string
          position: number | null
          query: string
          source: string
        }
        ComputedFields: never
        Insert: {
          clicks?: number
          country?: string
          day: string
          fetched_at?: string
          group_tag?: string
          id?: number
          impressions?: number
          page?: string
          position?: number | null
          query: string
          source: string
        }
        Update: {
          clicks?: number
          country?: string
          day?: string
          fetched_at?: string
          group_tag?: string
          id?: number
          impressions?: number
          page?: string
          position?: number | null
          query?: string
          source?: string
        }
        Relationships: []
      }
      search_perf_runs: {
        Row: {
          error: string | null
          id: string
          range_end: string | null
          range_start: string | null
          rows_saved: number | null
          source: string
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          error?: string | null
          id?: string
          range_end?: string | null
          range_start?: string | null
          rows_saved?: number | null
          source: string
          started_at?: string
          status?: string
        }
        Update: {
          error?: string | null
          id?: string
          range_end?: string | null
          range_start?: string | null
          rows_saved?: number | null
          source?: string
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      semrush_monthly_stats: {
        Row: {
          authority_score: number | null
          backlinks: number | null
          created_at: string
          domain: string
          id: string
          month: string
          notes: string | null
          organic_keywords: number | null
          organic_traffic: number | null
          referring_domains: number | null
          top_keywords: Json | null
          top_pages: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          authority_score?: number | null
          backlinks?: number | null
          created_at?: string
          domain?: string
          id?: string
          month: string
          notes?: string | null
          organic_keywords?: number | null
          organic_traffic?: number | null
          referring_domains?: number | null
          top_keywords?: Json | null
          top_pages?: Json | null
          updated_at?: string
        }
        Update: {
          authority_score?: number | null
          backlinks?: number | null
          created_at?: string
          domain?: string
          id?: string
          month?: string
          notes?: string | null
          organic_keywords?: number | null
          organic_traffic?: number | null
          referring_domains?: number | null
          top_keywords?: Json | null
          top_pages?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      seo_keyword_daily: {
        Row: {
          cpc: number | null
          created_at: string
          database: string
          estimated_traffic: number | null
          id: string
          keyword: string
          position: number | null
          previous_position: number | null
          raw: Json | null
          search_volume: number | null
          snapshot_date: string
          source: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          cpc?: number | null
          created_at?: string
          database?: string
          estimated_traffic?: number | null
          id?: string
          keyword: string
          position?: number | null
          previous_position?: number | null
          raw?: Json | null
          search_volume?: number | null
          snapshot_date: string
          source?: string
          url?: string | null
        }
        Update: {
          cpc?: number | null
          created_at?: string
          database?: string
          estimated_traffic?: number | null
          id?: string
          keyword?: string
          position?: number | null
          previous_position?: number | null
          raw?: Json | null
          search_volume?: number | null
          snapshot_date?: string
          source?: string
          url?: string | null
        }
        Relationships: []
      }
      seo_keyword_rankings: {
        Row: {
          clicks: number | null
          created_at: string
          ctr: number | null
          id: string
          impressions: number | null
          index_status: string
          keyword: string
          month: string
          notes: string | null
          position: number | null
          target_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clicks?: number | null
          created_at?: string
          ctr?: number | null
          id?: string
          impressions?: number | null
          index_status?: string
          keyword: string
          month: string
          notes?: string | null
          position?: number | null
          target_url?: string | null
          updated_at?: string
        }
        Update: {
          clicks?: number | null
          created_at?: string
          ctr?: number | null
          id?: string
          impressions?: number | null
          index_status?: string
          keyword?: string
          month?: string
          notes?: string | null
          position?: number | null
          target_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      seo_keyword_weekly: {
        Row: {
          clicks: number
          created_at: string
          ctr: number | null
          id: string
          impressions: number
          keyword: string
          position: number | null
          source: string
          target_url: string | null
          week_start: string
        }
        ComputedFields: never
        Insert: {
          clicks?: number
          created_at?: string
          ctr?: number | null
          id?: string
          impressions?: number
          keyword: string
          position?: number | null
          source?: string
          target_url?: string | null
          week_start: string
        }
        Update: {
          clicks?: number
          created_at?: string
          ctr?: number | null
          id?: string
          impressions?: number
          keyword?: string
          position?: number | null
          source?: string
          target_url?: string | null
          week_start?: string
        }
        Relationships: []
      }
      seo_tracked_keywords: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          keyword: string
          notes: string | null
          target_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          keyword: string
          notes?: string | null
          target_url?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          keyword?: string
          notes?: string | null
          target_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      serp_watch_api_usage: {
        Row: {
          calls: number
          day: string
        }
        ComputedFields: never
        Insert: {
          calls?: number
          day: string
        }
        Update: {
          calls?: number
          day?: string
        }
        Relationships: []
      }
      serp_watch_domains: {
        Row: {
          created_at: string
          domain: string
          is_own: boolean
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          domain: string
          is_own?: boolean
          sort_order?: number
        }
        Update: {
          created_at?: string
          domain?: string
          is_own?: boolean
          sort_order?: number
        }
        Relationships: []
      }
      serp_watch_phrases: {
        Row: {
          created_at: string
          group_tag: string
          id: string
          phrase: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_tag: string
          id?: string
          phrase: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          group_tag?: string
          id?: string
          phrase?: string
          sort_order?: number
        }
        Relationships: []
      }
      serp_watch_results: {
        Row: {
          fetched_at: string
          id: string
          phrase_id: string
          position: number | null
          run_id: string
          url: string | null
          volume: number | null
        }
        ComputedFields: never
        Insert: {
          fetched_at?: string
          id?: string
          phrase_id: string
          position?: number | null
          run_id: string
          url?: string | null
          volume?: number | null
        }
        Update: {
          fetched_at?: string
          id?: string
          phrase_id?: string
          position?: number | null
          run_id?: string
          url?: string | null
          volume?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "serp_watch_results_phrase_id_fkey"
            columns: ["phrase_id"]
            isOneToOne: false
            referencedRelation: "serp_watch_phrases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "serp_watch_results_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "serp_watch_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      serp_watch_runs: {
        Row: {
          calls_used: number
          chunks_done: number
          chunks_total: number
          created_at: string
          domain: string
          id: string
          last_error: string | null
          month: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          calls_used?: number
          chunks_done?: number
          chunks_total?: number
          created_at?: string
          domain: string
          id?: string
          last_error?: string | null
          month: string
          status?: string
          updated_at?: string
        }
        Update: {
          calls_used?: number
          chunks_done?: number
          chunks_total?: number
          created_at?: string
          domain?: string
          id?: string
          last_error?: string | null
          month?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      signal_settings: {
        Row: {
          completion_since: string
          id: string
          points: NonNullable<Json>
          recency: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completion_since?: string
          id?: string
          points?: NonNullable<Json>
          recency?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          completion_since?: string
          id?: string
          points?: NonNullable<Json>
          recency?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      site_backlink_snapshots: {
        Row: {
          authority_score: number | null
          backlinks: number | null
          captured_at: string
          created_at: string
          domain: string
          follows: number | null
          hidden_domains: string[]
          id: string
          nofollows: number | null
          referring_domains: number | null
          top_domains: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          authority_score?: number | null
          backlinks?: number | null
          captured_at?: string
          created_at?: string
          domain?: string
          follows?: number | null
          hidden_domains?: string[]
          id?: string
          nofollows?: number | null
          referring_domains?: number | null
          top_domains?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          authority_score?: number | null
          backlinks?: number | null
          captured_at?: string
          created_at?: string
          domain?: string
          follows?: number | null
          hidden_domains?: string[]
          id?: string
          nofollows?: number | null
          referring_domains?: number | null
          top_domains?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      site_texts: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: []
      }
      snitcher_visits: {
        Row: {
          company_country: string | null
          company_domain: string | null
          company_industry: string | null
          company_logo_url: string | null
          company_name: string | null
          company_size: string | null
          id: string
          organisation_uuid: string
          partner_slugs: string[]
          raw_data: Json | null
          session_ended_at: string | null
          session_started_at: string | null
          session_uuid: string
          synced_at: string
          visited_urls: NonNullable<Json>
          workspace_uuid: string
        }
        ComputedFields: never
        Insert: {
          company_country?: string | null
          company_domain?: string | null
          company_industry?: string | null
          company_logo_url?: string | null
          company_name?: string | null
          company_size?: string | null
          id?: string
          organisation_uuid: string
          partner_slugs?: string[]
          raw_data?: Json | null
          session_ended_at?: string | null
          session_started_at?: string | null
          session_uuid: string
          synced_at?: string
          visited_urls?: NonNullable<Json>
          workspace_uuid: string
        }
        Update: {
          company_country?: string | null
          company_domain?: string | null
          company_industry?: string | null
          company_logo_url?: string | null
          company_name?: string | null
          company_size?: string | null
          id?: string
          organisation_uuid?: string
          partner_slugs?: string[]
          raw_data?: Json | null
          session_ended_at?: string | null
          session_started_at?: string | null
          session_uuid?: string
          synced_at?: string
          visited_urls?: NonNullable<Json>
          workspace_uuid?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      underlag_forward_requests: {
        Row: {
          assessment_type: string
          company_name: string
          company_size: string | null
          consent_partner_share: boolean
          consent_text_version: string | null
          contact_name: string
          created_at: string
          delivered: number | null
          email: string
          id: string
          industry: string | null
          landing_page: string | null
          lead_id: string | null
          message: string | null
          partner_slugs: string[]
          pdf_filename: string | null
          pdf_path: string | null
          phone: string | null
          products: string[]
          result_url: string | null
          review_note: string | null
          reviewed_at: string | null
          session_pages: string[] | null
          source_page: string | null
          status: string
          tool_context: Json | null
          total: number | null
          underlag_summary: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assessment_type: string
          company_name: string
          company_size?: string | null
          consent_partner_share?: boolean
          consent_text_version?: string | null
          contact_name: string
          created_at?: string
          delivered?: number | null
          email: string
          id?: string
          industry?: string | null
          landing_page?: string | null
          lead_id?: string | null
          message?: string | null
          partner_slugs?: string[]
          pdf_filename?: string | null
          pdf_path?: string | null
          phone?: string | null
          products?: string[]
          result_url?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          session_pages?: string[] | null
          source_page?: string | null
          status?: string
          tool_context?: Json | null
          total?: number | null
          underlag_summary: string
          updated_at?: string
        }
        Update: {
          assessment_type?: string
          company_name?: string
          company_size?: string | null
          consent_partner_share?: boolean
          consent_text_version?: string | null
          contact_name?: string
          created_at?: string
          delivered?: number | null
          email?: string
          id?: string
          industry?: string | null
          landing_page?: string | null
          lead_id?: string | null
          message?: string | null
          partner_slugs?: string[]
          pdf_filename?: string | null
          pdf_path?: string | null
          phone?: string | null
          products?: string[]
          result_url?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          session_pages?: string[] | null
          source_page?: string | null
          status?: string
          tool_context?: Json | null
          total?: number | null
          underlag_summary?: string
          updated_at?: string
        }
        Relationships: []
      }
      underlag_submissions: {
        Row: {
          buyer_id: string | null
          buying_signal: string | null
          company: string
          consent: boolean
          consent_text_version: string | null
          created_at: string
          email: string
          email_status: string | null
          id: string
          landing_page: string | null
          name: string
          phone: string | null
          profile: NonNullable<Json>
          session_pages: string[] | null
          source_page: string | null
          tool_context: Json | null
          underlag_text: string
        }
        ComputedFields: never
        Insert: {
          buyer_id?: string | null
          buying_signal?: string | null
          company: string
          consent?: boolean
          consent_text_version?: string | null
          created_at?: string
          email: string
          email_status?: string | null
          id?: string
          landing_page?: string | null
          name: string
          phone?: string | null
          profile?: NonNullable<Json>
          session_pages?: string[] | null
          source_page?: string | null
          tool_context?: Json | null
          underlag_text?: string
        }
        Update: {
          buyer_id?: string | null
          buying_signal?: string | null
          company?: string
          consent?: boolean
          consent_text_version?: string | null
          created_at?: string
          email?: string
          email_status?: string | null
          id?: string
          landing_page?: string | null
          name?: string
          phone?: string | null
          profile?: NonNullable<Json>
          session_pages?: string[] | null
          source_page?: string | null
          tool_context?: Json | null
          underlag_text?: string
        }
        Relationships: []
      }
      unprofiled_partners: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_visible: boolean
          name: string
          note: string | null
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_visible?: boolean
          name: string
          note?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_visible?: boolean
          name?: string
          note?: string | null
          updated_at?: string
          website?: string | null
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
      vaam_events: {
        Row: {
          detail: string | null
          enrollment_id: string | null
          event: string
          id: string
          link_url: string | null
          occurred_at: string
          prospect_company: string | null
          prospect_email: string | null
          prospect_firstname: string | null
          prospect_id: string | null
          prospect_jobtitle: string | null
          prospect_lastname: string | null
          prospect_linkedin: string | null
          raw: NonNullable<Json>
          reason: string | null
          received_at: string
          sequence_id: string | null
          sequence_name: string | null
          thread_link: string | null
          version: number | null
        }
        ComputedFields: never
        Insert: {
          detail?: string | null
          enrollment_id?: string | null
          event: string
          id: string
          link_url?: string | null
          occurred_at: string
          prospect_company?: string | null
          prospect_email?: string | null
          prospect_firstname?: string | null
          prospect_id?: string | null
          prospect_jobtitle?: string | null
          prospect_lastname?: string | null
          prospect_linkedin?: string | null
          raw: NonNullable<Json>
          reason?: string | null
          received_at?: string
          sequence_id?: string | null
          sequence_name?: string | null
          thread_link?: string | null
          version?: number | null
        }
        Update: {
          detail?: string | null
          enrollment_id?: string | null
          event?: string
          id?: string
          link_url?: string | null
          occurred_at?: string
          prospect_company?: string | null
          prospect_email?: string | null
          prospect_firstname?: string | null
          prospect_id?: string | null
          prospect_jobtitle?: string | null
          prospect_lastname?: string | null
          prospect_linkedin?: string | null
          raw?: NonNullable<Json>
          reason?: string | null
          received_at?: string
          sequence_id?: string | null
          sequence_name?: string | null
          thread_link?: string | null
          version?: number | null
        }
        Relationships: []
      }
      visitor_analytics: {
        Row: {
          existing_customer_context: boolean
          geo_city: string | null
          geo_country: string | null
          geo_country_code: string | null
          geo_org: string | null
          geo_region: string | null
          id: string
          ip_anonymized: string | null
          is_bounce: boolean | null
          is_internal: boolean
          page_path: string
          referrer: string | null
          session_id: string | null
          stage: string | null
          time_on_page_seconds: number | null
          user_agent: string | null
          utm_source: string | null
          visited_at: string
        }
        ComputedFields: never
        Insert: {
          existing_customer_context?: boolean
          geo_city?: string | null
          geo_country?: string | null
          geo_country_code?: string | null
          geo_org?: string | null
          geo_region?: string | null
          id?: string
          ip_anonymized?: string | null
          is_bounce?: boolean | null
          is_internal?: boolean
          page_path: string
          referrer?: string | null
          session_id?: string | null
          stage?: string | null
          time_on_page_seconds?: number | null
          user_agent?: string | null
          utm_source?: string | null
          visited_at?: string
        }
        Update: {
          existing_customer_context?: boolean
          geo_city?: string | null
          geo_country?: string | null
          geo_country_code?: string | null
          geo_org?: string | null
          geo_region?: string | null
          id?: string
          ip_anonymized?: string | null
          is_bounce?: boolean | null
          is_internal?: boolean
          page_path?: string
          referrer?: string | null
          session_id?: string | null
          stage?: string | null
          time_on_page_seconds?: number | null
          user_agent?: string | null
          utm_source?: string | null
          visited_at?: string
        }
        Relationships: []
      }
      webinar_email_log: {
        Row: {
          id: string
          kind: string
          registration_id: string
          sent_at: string
          webinar_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind: string
          registration_id: string
          sent_at?: string
          webinar_id: string
        }
        Update: {
          id?: string
          kind?: string
          registration_id?: string
          sent_at?: string
          webinar_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "webinar_email_log_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "webinar_registrations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "webinar_email_log_webinar_id_fkey"
            columns: ["webinar_id"]
            isOneToOne: false
            referencedRelation: "webinars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "webinar_email_log_webinar_id_fkey"
            columns: ["webinar_id"]
            isOneToOne: false
            referencedRelation: "webinars_public"
            referencedColumns: ["id"]
          },
        ]
      }
      webinar_registrations: {
        Row: {
          buying_stage: string | null
          cancel_token: string
          cancel_token_hash: string
          cancelled_at: string | null
          company: string
          consent_followup: boolean
          consent_reminder: boolean
          consent_text_version: string
          created_at: string
          email: string
          first_name: string
          id: string
          landing_page: string | null
          last_name: string
          session_pages: Json | null
          source_page: string | null
          title: string
          tool_context: Json | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
          webinar_id: string
        }
        ComputedFields: never
        Insert: {
          buying_stage?: string | null
          cancel_token?: string
          cancel_token_hash: string
          cancelled_at?: string | null
          company: string
          consent_followup?: boolean
          consent_reminder: boolean
          consent_text_version: string
          created_at?: string
          email: string
          first_name: string
          id?: string
          landing_page?: string | null
          last_name: string
          session_pages?: Json | null
          source_page?: string | null
          title: string
          tool_context?: Json | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          webinar_id: string
        }
        Update: {
          buying_stage?: string | null
          cancel_token?: string
          cancel_token_hash?: string
          cancelled_at?: string | null
          company?: string
          consent_followup?: boolean
          consent_reminder?: boolean
          consent_text_version?: string
          created_at?: string
          email?: string
          first_name?: string
          id?: string
          landing_page?: string | null
          last_name?: string
          session_pages?: Json | null
          source_page?: string | null
          title?: string
          tool_context?: Json | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          webinar_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "webinar_registrations_webinar_id_fkey"
            columns: ["webinar_id"]
            isOneToOne: false
            referencedRelation: "webinars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "webinar_registrations_webinar_id_fkey"
            columns: ["webinar_id"]
            isOneToOne: false
            referencedRelation: "webinars_public"
            referencedColumns: ["id"]
          },
        ]
      }
      webinars: {
        Row: {
          body: string | null
          created_at: string
          description: string
          duration_min: number
          id: string
          join_url: string | null
          recording_url: string | null
          slug: string
          speakers: string | null
          starts_at: string
          status: string
          theme: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          description: string
          duration_min?: number
          id?: string
          join_url?: string | null
          recording_url?: string | null
          slug: string
          speakers?: string | null
          starts_at: string
          status?: string
          theme: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string | null
          created_at?: string
          description?: string
          duration_min?: number
          id?: string
          join_url?: string | null
          recording_url?: string | null
          slug?: string
          speakers?: string | null
          starts_at?: string
          status?: string
          theme?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      wrapped_report_contacts: {
        Row: {
          audience: string
          company_id: string | null
          company_name: string
          contact_name: string
          created_at: string
          email: string | null
          id: string
          linkedin: string | null
          note: string | null
          partner_slug: string | null
          phone: string | null
          title: string | null
          updated_at: string
          vendor_slug: string | null
        }
        ComputedFields: never
        Insert: {
          audience?: string
          company_id?: string | null
          company_name: string
          contact_name?: string
          created_at?: string
          email?: string | null
          id?: string
          linkedin?: string | null
          note?: string | null
          partner_slug?: string | null
          phone?: string | null
          title?: string | null
          updated_at?: string
          vendor_slug?: string | null
        }
        Update: {
          audience?: string
          company_id?: string | null
          company_name?: string
          contact_name?: string
          created_at?: string
          email?: string | null
          id?: string
          linkedin?: string | null
          note?: string | null
          partner_slug?: string | null
          phone?: string | null
          title?: string | null
          updated_at?: string
          vendor_slug?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wrapped_report_contacts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "register_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wrapped_report_contacts_partner_slug_fkey"
            columns: ["partner_slug"]
            isOneToOne: false
            referencedRelation: "assignment_profiles_public"
            referencedColumns: ["partner_slug"]
          },
          {
            foreignKeyName: "wrapped_report_contacts_partner_slug_fkey"
            columns: ["partner_slug"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_slug"]
          },
          {
            foreignKeyName: "wrapped_report_contacts_partner_slug_fkey"
            columns: ["partner_slug"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_slug"]
          },
          {
            foreignKeyName: "wrapped_report_contacts_partner_slug_fkey"
            columns: ["partner_slug"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "wrapped_report_contacts_partner_slug_fkey"
            columns: ["partner_slug"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "wrapped_report_contacts_partner_slug_fkey"
            columns: ["partner_slug"]
            isOneToOne: false
            referencedRelation: "partners_mcp_v1"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "wrapped_report_contacts_partner_slug_fkey"
            columns: ["partner_slug"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "wrapped_report_contacts_vendor_slug_fkey"
            columns: ["vendor_slug"]
            isOneToOne: false
            referencedRelation: "isv_vendors"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "wrapped_report_contacts_vendor_slug_fkey"
            columns: ["vendor_slug"]
            isOneToOne: false
            referencedRelation: "isv_vendors_d365_public"
            referencedColumns: ["slug"]
          },
        ]
      }
    }
    Views: {
      assignment_profiles_public: {
        Row: {
          delivery_modes: string[] | null
          experience_summary: string | null
          guide_slug: string | null
          heading: string | null
          id: string | null
          industries: string[] | null
          last_reviewed_at: string | null
          logo_dark_bg: boolean | null
          logo_url: string | null
          onsite_cities: string[] | null
          partner_name: string | null
          partner_slug: string | null
          products: string[] | null
          public_evidence_types: string[] | null
          regions: string[] | null
          remote_available: boolean | null
          typical_assignments: string[] | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "partner_assignment_profiles_guide_slug_fkey"
            columns: ["guide_slug"]
            isOneToOne: false
            referencedRelation: "competence_guides"
            referencedColumns: ["slug"]
          },
        ]
      }
      bc_isv_products_v1: {
        Row: {
          available_in: string[] | null
          bc_editorial_context: string | null
          bc_intro: string | null
          bc_seo_description: string | null
          bc_seo_title: string | null
          bc_slug: string | null
          best_for: string | null
          category: string | null
          compatible_products: string[] | null
          considerations: string | null
          d365_url: string | null
          help_placement: string | null
          industries: string[] | null
          information_status: string | null
          integration_type: string | null
          is_verified: boolean | null
          last_verified_date: string | null
          partner_slugs: string[] | null
          premium_product: boolean | null
          premium_vendor: boolean | null
          product_id: string | null
          product_name: string | null
          product_website: string | null
          schema_version: string | null
          short_description: string | null
          subcategory: string | null
          updated_at: string | null
          use_case: string | null
          use_case_label: string | null
          use_cases: string[] | null
          vendor_description: string | null
          vendor_id: string | null
          vendor_information_status: string | null
          vendor_last_verified_date: string | null
          vendor_logo_url: string | null
          vendor_name: string | null
          vendor_website: string | null
          what: string | null
          when_fits: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "isv_solutions_vendor_slug_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "isv_vendors"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "isv_solutions_vendor_slug_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "isv_vendors_d365_public"
            referencedColumns: ["slug"]
          },
        ]
      }
      bc_partners_v1: {
        Row: {
          bc_competencies: Json | null
          field_meta: Json | null
          fixed_price_start: Json | null
          industry_solution_industries: string[] | null
          industry_solution_name: string | null
          industry_solution_type: string | null
          information_status: string | null
          information_verified_at: string | null
          migration_sources: Json | null
          partner_id: string | null
          partner_name: string | null
          partner_slug: string | null
          partner_status: string | null
          schema_version: string | null
          support_level: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      export_bc_partner_v1: {
        Row: {
          bc_competencies: Json | null
          customer_size_ranges: Json | null
          delivery_models: Json | null
          geography: string[] | null
          industries: Json | null
          industry_solutions: Json | null
          last_verified_at: string | null
          logo_url: string | null
          migration_experience: Json | null
          office_cities: string[] | null
          partner_id: string | null
          partner_name: string | null
          partner_slug: string | null
          profile_url: string | null
          project_types: Json | null
          revenue_ranges: Json | null
          schema_version: string | null
          verification_status: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      guide_isv_solutions_v1: {
        Row: {
          available_in: string[] | null
          best_for: string | null
          category: string | null
          compatible_products: string[] | null
          considerations: string | null
          d365_url: string | null
          industries: string[] | null
          information_status: string | null
          integration_type: string | null
          is_verified: boolean | null
          last_verified_date: string | null
          partner_slugs: string[] | null
          premium_product: boolean | null
          premium_vendor: boolean | null
          product_id: string | null
          product_name: string | null
          product_website: string | null
          schema_version: string | null
          short_description: string | null
          subcategory: string | null
          updated_at: string | null
          use_cases: string[] | null
          vendor_id: string | null
          vendor_logo_url: string | null
          vendor_name: string | null
          vendor_website: string | null
          what: string | null
          when_fits: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "isv_solutions_vendor_slug_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "isv_vendors"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "isv_solutions_vendor_slug_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "isv_vendors_d365_public"
            referencedColumns: ["slug"]
          },
        ]
      }
      isv_products_d365_public: {
        Row: {
          appsource_rating: number | null
          appsource_rating_count: number | null
          appsource_url: string | null
          best_for: string | null
          business_central_relevance: string | null
          category: string | null
          combos: string[] | null
          considerations: string | null
          contact_center_relevance: string | null
          customer_cases: Json | null
          customer_insights_relevance: string | null
          customer_service_relevance: string | null
          delivery_model: string | null
          demo_video_url: string | null
          editorial_tier: string | null
          field_service_relevance: string | null
          finance_relevance: string | null
          geo: string[] | null
          industries: string[] | null
          industry_focus: string[] | null
          information_status: string | null
          integration_evidence: Json | null
          is_published: boolean | null
          last_verified_date: string | null
          lifecycle_note: string | null
          lifecycle_status: string | null
          logo_url: string | null
          name: string | null
          nordic_relevance: string | null
          partner_evidence: Json | null
          partner_slugs: string[] | null
          premium_product: boolean | null
          product_features: Json | null
          product_gallery: Json | null
          products: string[] | null
          publication_wave: string | null
          sales_relevance: string | null
          short_description: string | null
          solution_id: string | null
          solution_kind: string | null
          sort_order: number | null
          source_status: string | null
          source_url: string | null
          subcategory: string | null
          successor_solution_id: string | null
          supply_chain_relevance: string | null
          tags: string[] | null
          tier: string | null
          type: string | null
          updated_at: string | null
          use_cases: string[] | null
          vendor: string | null
          vendor_slug: string | null
          vendor_website: string | null
          verified_at: string | null
          what: string | null
          when_fits: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "isv_solutions_vendor_slug_fkey"
            columns: ["vendor_slug"]
            isOneToOne: false
            referencedRelation: "isv_vendors"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "isv_solutions_vendor_slug_fkey"
            columns: ["vendor_slug"]
            isOneToOne: false
            referencedRelation: "isv_vendors_d365_public"
            referencedColumns: ["slug"]
          },
        ]
      }
      isv_solution_overrides_public: {
        Row: {
          combos: string[] | null
          industries: string[] | null
          partner_slugs: string[] | null
          products: string[] | null
          short_description: string | null
          solution_id: string | null
          use_cases: string[] | null
          vendor_name: string | null
          vendor_updated_at: string | null
          vendor_website: string | null
          what: string | null
          when_fits: string | null
        }
        ComputedFields: never
        Insert: {
          combos?: string[] | null
          industries?: string[] | null
          partner_slugs?: string[] | null
          products?: string[] | null
          short_description?: string | null
          solution_id?: string | null
          use_cases?: string[] | null
          vendor_name?: string | null
          vendor_updated_at?: string | null
          vendor_website?: string | null
          what?: string | null
          when_fits?: string | null
        }
        Update: {
          combos?: string[] | null
          industries?: string[] | null
          partner_slugs?: string[] | null
          products?: string[] | null
          short_description?: string | null
          solution_id?: string | null
          use_cases?: string[] | null
          vendor_name?: string | null
          vendor_updated_at?: string | null
          vendor_website?: string | null
          what?: string | null
          when_fits?: string | null
        }
        Relationships: []
      }
      isv_vendors_d365_public: {
        Row: {
          description: string | null
          information_status: string | null
          last_verified_date: string | null
          logo_url: string | null
          name: string | null
          office_city: string | null
          office_country: string | null
          office_scope: string | null
          premium_vendor: boolean | null
          slug: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          information_status?: string | null
          last_verified_date?: string | null
          logo_url?: string | null
          name?: string | null
          office_city?: string | null
          office_country?: string | null
          office_scope?: string | null
          premium_vendor?: boolean | null
          slug?: string | null
          website?: string | null
        }
        Update: {
          description?: string | null
          information_status?: string | null
          last_verified_date?: string | null
          logo_url?: string | null
          name?: string | null
          office_city?: string | null
          office_country?: string | null
          office_scope?: string | null
          premium_vendor?: boolean | null
          slug?: string | null
          website?: string | null
        }
        Relationships: []
      }
      miljonfragor_public: {
        Row: {
          advice: string | null
          answer_a: string | null
          answer_b: string | null
          answer_c: string | null
          answer_d: string | null
          category: string | null
          comment: string | null
          id: string | null
          image_focus_x: number | null
          image_focus_y: number | null
          image_url: string | null
          next_step: Json | null
          number: number | null
          og_image_url: string | null
          published_at: string | null
          question: string | null
          related_links: Json | null
          seo_description: string | null
          seo_title: string | null
          slug: string | null
          updated_at: string | null
          voting_open: boolean | null
        }
        ComputedFields: never
        Relationships: []
      }
      partner_card_event_monthly: {
        Row: {
          card_type: string | null
          event_count: number | null
          event_name: string | null
          partner_id: string | null
          partner_slug: string | null
          period_month: string | null
          product_area: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_card_form_conversion_monthly: {
        Row: {
          card_type: string | null
          conversion_pct: number | null
          forms_started: number | null
          forms_submitted: number | null
          partner_id: string | null
          partner_slug: string | null
          period_month: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_card_metrics_monthly: {
        Row: {
          card_type: string | null
          case_clicks: number | null
          comparison_events: number | null
          competency_clicks: number | null
          form_conversion_pct: number | null
          forms_started: number | null
          forms_submitted: number | null
          other_events: number | null
          outbound_clicks: number | null
          partner_id: string | null
          partner_slug: string | null
          period_month: string | null
          profile_views: number | null
          shortlist_saves: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_engagement_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_events_public: {
        Row: {
          created_at: string | null
          description: string | null
          end_time: string | null
          event_date: string | null
          event_link: string | null
          event_time: string | null
          id: string | null
          image_url: string | null
          is_online: boolean | null
          location: string | null
          partner_id: string | null
          recording_available: boolean | null
          recording_url: string | null
          registration_deadline: string | null
          registration_link: string | null
          status: string | null
          title: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          end_time?: string | null
          event_date?: string | null
          event_link?: string | null
          event_time?: string | null
          id?: string | null
          image_url?: string | null
          is_online?: boolean | null
          location?: string | null
          partner_id?: string | null
          recording_available?: boolean | null
          recording_url?: string | null
          registration_deadline?: string | null
          registration_link?: string | null
          status?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          end_time?: string | null
          event_date?: string | null
          event_link?: string | null
          event_time?: string | null
          id?: string | null
          image_url?: string | null
          is_online?: boolean | null
          location?: string | null
          partner_id?: string | null
          recording_available?: boolean | null
          recording_url?: string | null
          registration_deadline?: string | null
          registration_link?: string | null
          status?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_events_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_exposure_monthly: {
        Row: {
          added_to_comparison: number | null
          click_through_pct: number | null
          comparison_impressions: number | null
          comparison_page_exposures: number | null
          filter_exposures: number | null
          filter_impressions: number | null
          industry_page_exposures: number | null
          list_impressions: number | null
          match_impressions: number | null
          other_page_exposures: number | null
          partner_id: string | null
          partner_slug: string | null
          period_month: string | null
          total_exposures: number | null
          unique_sessions: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      partner_product_group_membership: {
        Row: {
          any_published: boolean | null
          group_key: string | null
          partner_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "partner_product_profiles_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "bc_partners_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_product_profiles_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "export_bc_partner_v1"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "partner_product_profiles_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_product_profiles_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_basic_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_product_profiles_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partners_basic_public: {
        Row: {
          content_i18n: Json | null
          created_at: string | null
          extended_content: string | null
          extended_content_updated_at: string | null
          extended_summary: string | null
          id: string | null
          information_status: string | null
          information_verified_at: string | null
          name: string | null
          nordic_offices: Json | null
          observed_company_sizes: Json | null
          observed_delivery_geo: Json | null
          observed_industries: Json | null
          observed_locations: string[] | null
          observed_products: Json | null
          observed_revenue: Json | null
          observed_updated_at: string | null
          profile_level: string | null
          publish_d365guide: boolean | null
          slug: string | null
          updated_at: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          content_i18n?: Json | null
          created_at?: string | null
          extended_content?: string | null
          extended_content_updated_at?: string | null
          extended_summary?: string | null
          id?: string | null
          information_status?: string | null
          information_verified_at?: string | null
          name?: string | null
          nordic_offices?: Json | null
          observed_company_sizes?: Json | null
          observed_delivery_geo?: Json | null
          observed_industries?: Json | null
          observed_locations?: string[] | null
          observed_products?: Json | null
          observed_revenue?: Json | null
          observed_updated_at?: string | null
          profile_level?: string | null
          publish_d365guide?: boolean | null
          slug?: string | null
          updated_at?: string | null
          website?: string | null
        }
        Update: {
          content_i18n?: Json | null
          created_at?: string | null
          extended_content?: string | null
          extended_content_updated_at?: string | null
          extended_summary?: string | null
          id?: string | null
          information_status?: string | null
          information_verified_at?: string | null
          name?: string | null
          nordic_offices?: Json | null
          observed_company_sizes?: Json | null
          observed_delivery_geo?: Json | null
          observed_industries?: Json | null
          observed_locations?: string[] | null
          observed_products?: Json | null
          observed_revenue?: Json | null
          observed_updated_at?: string | null
          profile_level?: string | null
          publish_d365guide?: boolean | null
          slug?: string | null
          updated_at?: string | null
          website?: string | null
        }
        Relationships: []
      }
      partners_mcp_v1: {
        Row: {
          ai_summary: string | null
          applications: string[] | null
          customer_examples: string[] | null
          description: string | null
          geography: string[] | null
          implementations_done: string | null
          industries: string[] | null
          is_featured: boolean | null
          name: string | null
          office_cities: string[] | null
          positioning_statement: string | null
          secondary_industries: string[] | null
          slug: string | null
          team_size_sweden: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          ai_summary?: string | null
          applications?: string[] | null
          customer_examples?: string[] | null
          description?: string | null
          geography?: string[] | null
          implementations_done?: string | null
          industries?: string[] | null
          is_featured?: boolean | null
          name?: string | null
          office_cities?: string[] | null
          positioning_statement?: string | null
          secondary_industries?: string[] | null
          slug?: string | null
          team_size_sweden?: string | null
          website?: string | null
        }
        Update: {
          ai_summary?: string | null
          applications?: string[] | null
          customer_examples?: string[] | null
          description?: string | null
          geography?: string[] | null
          implementations_done?: string | null
          industries?: string[] | null
          is_featured?: boolean | null
          name?: string | null
          office_cities?: string[] | null
          positioning_statement?: string | null
          secondary_industries?: string[] | null
          slug?: string | null
          team_size_sweden?: string | null
          website?: string | null
        }
        Relationships: []
      }
      partners_public: {
        Row: {
          agreement_signed: boolean | null
          ai_profile: Json | null
          ai_summary: string | null
          ai_summary_full: string | null
          ai_summary_generated_at: string | null
          ai_tags: string[] | null
          applications: string[] | null
          best_fit_for: string[] | null
          contact_person: string | null
          contact_photo_url: string | null
          content_i18n: Json | null
          created_at: string | null
          customer_examples: string[] | null
          delivery_profile: Json | null
          description: string | null
          email: string | null
          extended_competencies: Json | null
          extended_content: string | null
          extended_content_updated_at: string | null
          geography: string[] | null
          id: string | null
          implementations_done: string | null
          implementations_per_app: Json | null
          industries: string[] | null
          industry_apps: Json | null
          industry_pitches: Json | null
          information_status: string | null
          information_verified_at: string | null
          is_featured: boolean | null
          key_differentiators: string[] | null
          key_differentiators_source: string | null
          logo_dark_bg: boolean | null
          logo_url: string | null
          map_url: string | null
          name: string | null
          nordic_offices: Json | null
          not_a_fit: string[] | null
          office_cities: string[] | null
          partner_size_tier: number | null
          partner_size_tier_needs_review: boolean | null
          phone: string | null
          positioning_statement: string | null
          product_filters: Json | null
          public_focus_tags: string[] | null
          public_profile_sources: string[] | null
          public_profile_summary: string | null
          public_profile_updated_at: string | null
          public_topics_12m: string[] | null
          publish_d365guide: boolean | null
          related_party: boolean | null
          secondary_industries: string[] | null
          slug: string | null
          team_size_per_app: Json | null
          team_size_sweden: string | null
          updated_at: string | null
          website: string | null
          youtube_video_id: string | null
        }
        ComputedFields: never
        Insert: {
          agreement_signed?: boolean | null
          ai_profile?: Json | null
          ai_summary?: string | null
          ai_summary_full?: string | null
          ai_summary_generated_at?: string | null
          ai_tags?: string[] | null
          applications?: string[] | null
          best_fit_for?: string[] | null
          contact_person?: string | null
          contact_photo_url?: string | null
          content_i18n?: Json | null
          created_at?: string | null
          customer_examples?: string[] | null
          delivery_profile?: Json | null
          description?: string | null
          email?: string | null
          extended_competencies?: Json | null
          extended_content?: string | null
          extended_content_updated_at?: string | null
          geography?: string[] | null
          id?: string | null
          implementations_done?: string | null
          implementations_per_app?: Json | null
          industries?: string[] | null
          industry_apps?: Json | null
          industry_pitches?: Json | null
          information_status?: string | null
          information_verified_at?: string | null
          is_featured?: boolean | null
          key_differentiators?: string[] | null
          key_differentiators_source?: string | null
          logo_dark_bg?: boolean | null
          logo_url?: string | null
          map_url?: string | null
          name?: string | null
          nordic_offices?: Json | null
          not_a_fit?: string[] | null
          office_cities?: string[] | null
          partner_size_tier?: number | null
          partner_size_tier_needs_review?: boolean | null
          phone?: string | null
          positioning_statement?: string | null
          product_filters?: Json | null
          public_focus_tags?: string[] | null
          public_profile_sources?: string[] | null
          public_profile_summary?: string | null
          public_profile_updated_at?: string | null
          public_topics_12m?: string[] | null
          publish_d365guide?: boolean | null
          related_party?: boolean | null
          secondary_industries?: string[] | null
          slug?: string | null
          team_size_per_app?: Json | null
          team_size_sweden?: string | null
          updated_at?: string | null
          website?: string | null
          youtube_video_id?: string | null
        }
        Update: {
          agreement_signed?: boolean | null
          ai_profile?: Json | null
          ai_summary?: string | null
          ai_summary_full?: string | null
          ai_summary_generated_at?: string | null
          ai_tags?: string[] | null
          applications?: string[] | null
          best_fit_for?: string[] | null
          contact_person?: string | null
          contact_photo_url?: string | null
          content_i18n?: Json | null
          created_at?: string | null
          customer_examples?: string[] | null
          delivery_profile?: Json | null
          description?: string | null
          email?: string | null
          extended_competencies?: Json | null
          extended_content?: string | null
          extended_content_updated_at?: string | null
          geography?: string[] | null
          id?: string | null
          implementations_done?: string | null
          implementations_per_app?: Json | null
          industries?: string[] | null
          industry_apps?: Json | null
          industry_pitches?: Json | null
          information_status?: string | null
          information_verified_at?: string | null
          is_featured?: boolean | null
          key_differentiators?: string[] | null
          key_differentiators_source?: string | null
          logo_dark_bg?: boolean | null
          logo_url?: string | null
          map_url?: string | null
          name?: string | null
          nordic_offices?: Json | null
          not_a_fit?: string[] | null
          office_cities?: string[] | null
          partner_size_tier?: number | null
          partner_size_tier_needs_review?: boolean | null
          phone?: string | null
          positioning_statement?: string | null
          product_filters?: Json | null
          public_focus_tags?: string[] | null
          public_profile_sources?: string[] | null
          public_profile_summary?: string | null
          public_profile_updated_at?: string | null
          public_topics_12m?: string[] | null
          publish_d365guide?: boolean | null
          related_party?: boolean | null
          secondary_industries?: string[] | null
          slug?: string | null
          team_size_per_app?: Json | null
          team_size_sweden?: string | null
          updated_at?: string | null
          website?: string | null
          youtube_video_id?: string | null
        }
        Relationships: []
      }
      webinars_public: {
        Row: {
          body: string | null
          created_at: string | null
          description: string | null
          duration_min: number | null
          id: string | null
          recording_url: string | null
          slug: string | null
          speakers: string | null
          starts_at: string | null
          status: string | null
          theme: string | null
          title: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string | null
          description?: string | null
          duration_min?: number | null
          id?: string | null
          recording_url?: string | null
          slug?: string | null
          speakers?: string | null
          starts_at?: string | null
          status?: string | null
          theme?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string | null
          description?: string | null
          duration_min?: number | null
          id?: string | null
          recording_url?: string | null
          slug?: string | null
          speakers?: string | null
          starts_at?: string | null
          status?: string | null
          theme?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      advisory_log_event: {
        Args: { _meta: Json; _name: string }
        Returns: undefined
      }
      advisory_next_nda_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      bc_isv_use_case: { Args: { _category: string }; Returns: string }
      bc_isv_use_case_label: { Args: { _key: string }; Returns: string }
      bc_source_label: { Args: { s: string }; Returns: string }
      buyer_stage_month_counts: {
        Args: { _since: string }
        Returns: {
          month: string
          stage: string
          views: number
        }[]
      }
      consent_log_event: {
        Args: { _event: string; _site: string; _version: string }
        Returns: undefined
      }
      d365_videos_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      demand_company_domain: { Args: { _email: string }; Returns: string }
      demand_is_partner_self: {
        Args: { _email: string; _message: string; _source_page: string }
        Returns: boolean
      }
      demand_log: {
        Args: { _email: string; _object: string; _path: string; _type: string }
        Returns: undefined
      }
      editor_industry_stats: { Args: { _groups: Json }; Returns: Json }
      get_all_partner_names: {
        Args: Record<PropertyKey, never>
        Returns: {
          agreement_signed: boolean
          id: string
          is_featured: boolean
          name: string
          product_filters: Json
          slug: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      industry_stats_path: { Args: { _url: string }; Returns: string }
      inquiry_followup_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      journey_log_event: {
        Args: { _meta: Json; _name: string }
        Returns: undefined
      }
      journey_type_for_placement: {
        Args: { _placement: string }
        Returns: string
      }
      miljonfraga_editor_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          homepage_clicks: number
          next_step_clicks: number
          question_id: string
          related_clicks: number
          shares: number
          sources: Json
          views: number
          visitors: number
          vote_share: number
          votes: number
        }[]
      }
      miljonfraga_reorder: { Args: { _ids: string[] }; Returns: undefined }
      miljonfraga_vote_counts: {
        Args: { _question?: string }
        Returns: {
          choice: string
          question_id: string
          votes: number
        }[]
      }
      newsletter_claim_confirmation: {
        Args: { _details: Json; _email: string; _hash: string }
        Returns: boolean
      }
      newsletter_confirm_token: { Args: { _hash: string }; Returns: boolean }
      newsletter_register_contact: {
        Args: {
          _company: string
          _email: string
          _list: string
          _name?: string
          _slug: string
        }
        Returns: undefined
      }
      page_stage_activate: {
        Args: { _comment?: string; _restore_version?: number }
        Returns: Json
      }
      page_stage_column_defaults: { Args: { _table: unknown }; Returns: Json }
      page_stage_context_for_path: { Args: { _path: string }; Returns: boolean }
      page_stage_distribution: {
        Args: { _days: number; _include_internal?: boolean }
        Returns: {
          stage: string
          views: number
        }[]
      }
      page_stage_for_path: { Args: { _path: string }; Returns: string }
      page_stage_normalize: { Args: { _path: string }; Returns: string }
      page_stage_path_views: {
        Args: { _days: number; _include_internal?: boolean }
        Returns: Json
      }
      page_stage_reset_draft: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      page_stage_unmarked: {
        Args: { _days: number; _include_internal?: boolean }
        Returns: {
          path: string
          views: number
        }[]
      }
      partner_mark_self_update: {
        Args: { _partner_id: string }
        Returns: undefined
      }
      partner_month_stats: {
        Args: { _end: string; _slug: string; _start: string }
        Returns: {
          card_views: number
          comparisons: number
          filter_views: number
          match_recommended: number
          onward_clicks: number
          profile_visits: number
          saved: number
          site_card_views: number
          unique_visitors: number
        }[]
      }
      partner_report_autogen_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      partner_report_monthly_dispatch: {
        Args: { target_month?: string }
        Returns: undefined
      }
      public_buyer_stage_shares: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      public_isv_contacts_d365: {
        Args: Record<PropertyKey, never>
        Returns: {
          contact_email: string
          contact_name: string
          contact_phone: string
          key: string
          kind: string
        }[]
      }
      public_isv_product_facts: {
        Args: Record<PropertyKey, never>
        Returns: {
          countries: Json
          price_info: string
          solution_id: string
          target_size: string
          technical_model: string
        }[]
      }
      public_market_interest: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      public_market_pulse: { Args: Record<PropertyKey, never>; Returns: Json }
      public_miljonfraga_totals: {
        Args: Record<PropertyKey, never>
        Returns: {
          question_id: string
          votes: number
        }[]
      }
      public_partner_profile_designs: {
        Args: Record<PropertyKey, never>
        Returns: {
          partner_slug: string
          reviewed_at: string
          theme: Json
        }[]
      }
      public_verified_isv_contacts: {
        Args: Record<PropertyKey, never>
        Returns: {
          contact_email: string
          contact_name: string
          contact_phone: string
          key: string
          kind: string
        }[]
      }
      report_cron_secret: { Args: Record<PropertyKey, never>; Returns: string }
      search_perf_dispatch: { Args: { payload: Json }; Returns: number }
      teaser_engagement_stats: {
        Args: { end_ts: string; start_ts: string }
        Returns: {
          engaged_share_pct: number
          profile_views: number
        }[]
      }
      teaser_exposure_counts: {
        Args: { end_ts: string; start_ts: string }
        Returns: {
          partners_in_comparisons: number
          partners_in_filters: number
          partners_on_industry_pages: number
        }[]
      }
      teaser_market_stats: {
        Args: { end_ts: string; start30: string; start90: string }
        Returns: {
          avg_time_sec: number
          pages30: number
          pages90: number
          visitors30: number
          visitors90: number
        }[]
      }
      teaser_market_stats_v2: {
        Args: {
          end_ts: string
          prev30_start: string
          start30: string
          start90: string
        }
        Returns: {
          avg_time_sec: number
          pages30: number
          pages90: number
          sessions30: number
          visitors_prev30: number
          visitors30: number
          visitors90: number
        }[]
      }
      webinar_mailer_has_work: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      webinar_mailer_needs_frequent_runs: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      webinar_mailer_tick: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      webinar_newsletter_cleanup: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      webinar_newsletter_maintenance: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      webinar_sync_mailer_schedule: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "editor"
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
      app_role: ["admin", "editor"],
    },
  },
} as const
