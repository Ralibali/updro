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
      agency_portals: {
        Row: {
          brief: string
          client_contact: string
          client_name: string
          created_at: string
          deliveries: Json
          extras: Json
          history: Json
          id: string
          is_open: boolean
          owner_contact: string
          owner_id: string
          revision: number
          source_offer_id: string | null
          title: string
          token_expires_at: string | null
          token_hash: string | null
          updated_at: string
        }
        Insert: {
          brief?: string
          client_contact?: string
          client_name: string
          created_at?: string
          deliveries?: Json
          extras?: Json
          history?: Json
          id?: string
          is_open?: boolean
          owner_contact?: string
          owner_id: string
          revision?: number
          source_offer_id?: string | null
          title: string
          token_expires_at?: string | null
          token_hash?: string | null
          updated_at?: string
        }
        Update: {
          brief?: string
          client_contact?: string
          client_name?: string
          created_at?: string
          deliveries?: Json
          extras?: Json
          history?: Json
          id?: string
          is_open?: boolean
          owner_contact?: string
          owner_id?: string
          revision?: number
          source_offer_id?: string | null
          title?: string
          token_expires_at?: string | null
          token_hash?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agency_portals_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agency_portals_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agency_portals_source_offer_id_fkey"
            columns: ["source_offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      article_queue: {
        Row: {
          article_type: string
          category: string
          city: string | null
          created_at: string
          created_by: string | null
          estimated_difficulty: string | null
          generated_article_id: string | null
          id: string
          last_error: string | null
          priority: number
          publish_at: string | null
          retry_count: number
          search_intent: string | null
          status: string
          suggested_length: number
          target_keyword: string
          topic: string
          updated_at: string
          why_this_topic: string | null
        }
        Insert: {
          article_type?: string
          category: string
          city?: string | null
          created_at?: string
          created_by?: string | null
          estimated_difficulty?: string | null
          generated_article_id?: string | null
          id?: string
          last_error?: string | null
          priority?: number
          publish_at?: string | null
          retry_count?: number
          search_intent?: string | null
          status?: string
          suggested_length?: number
          target_keyword: string
          topic: string
          updated_at?: string
          why_this_topic?: string | null
        }
        Update: {
          article_type?: string
          category?: string
          city?: string | null
          created_at?: string
          created_by?: string | null
          estimated_difficulty?: string | null
          generated_article_id?: string | null
          id?: string
          last_error?: string | null
          priority?: number
          publish_at?: string | null
          retry_count?: number
          search_intent?: string | null
          status?: string
          suggested_length?: number
          target_keyword?: string
          topic?: string
          updated_at?: string
          why_this_topic?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "article_queue_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_queue_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_queue_generated_article_id_fkey"
            columns: ["generated_article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      articles: {
        Row: {
          article_type: string
          author_name: string
          author_role: string
          category: string
          city: string | null
          created_at: string
          faq: Json
          generated_by: string | null
          h1: string
          id: string
          intro: string
          meta_desc: string
          meta_title: string
          published_date: string
          read_time_minutes: number | null
          related_links: Json
          sections: Json
          slug: string
          status: string
          target_keyword: string | null
          updated_at: string
          updated_date: string
        }
        Insert: {
          article_type?: string
          author_name?: string
          author_role?: string
          category: string
          city?: string | null
          created_at?: string
          faq?: Json
          generated_by?: string | null
          h1: string
          id?: string
          intro: string
          meta_desc: string
          meta_title: string
          published_date?: string
          read_time_minutes?: number | null
          related_links?: Json
          sections?: Json
          slug: string
          status?: string
          target_keyword?: string | null
          updated_at?: string
          updated_date?: string
        }
        Update: {
          article_type?: string
          author_name?: string
          author_role?: string
          category?: string
          city?: string | null
          created_at?: string
          faq?: Json
          generated_by?: string | null
          h1?: string
          id?: string
          intro?: string
          meta_desc?: string
          meta_title?: string
          published_date?: string
          read_time_minutes?: number | null
          related_links?: Json
          sections?: Json
          slug?: string
          status?: string
          target_keyword?: string | null
          updated_at?: string
          updated_date?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          details: Json | null
          id: string
          target_id: string | null
          target_type: string
        }
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type: string
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_admin_id_fkey"
            columns: ["admin_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_admin_id_fkey"
            columns: ["admin_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_codes: {
        Row: {
          active: boolean
          code: string
          created_at: string
          lead_credits: number
          max_uses: number
          trial_days: number
          used_count: number
        }
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          lead_credits?: number
          max_uses?: number
          trial_days?: number
          used_count?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          lead_credits?: number
          max_uses?: number
          trial_days?: number
          used_count?: number
        }
        Relationships: []
      }
      click_events: {
        Row: {
          created_at: string
          element_text: string | null
          event_name: string
          id: string
          metadata: Json | null
          path: string
          session_id: string
        }
        Insert: {
          created_at?: string
          element_text?: string | null
          event_name: string
          id?: string
          metadata?: Json | null
          path: string
          session_id: string
        }
        Update: {
          created_at?: string
          element_text?: string | null
          event_name?: string
          id?: string
          metadata?: Json | null
          path?: string
          session_id?: string
        }
        Relationships: []
      }
      edge_function_logs: {
        Row: {
          created_at: string
          duration_ms: number
          error: string | null
          function_name: string
          id: string
          ip_hash: string | null
          meta: Json
          ok: boolean
          status_code: number
        }
        Insert: {
          created_at?: string
          duration_ms: number
          error?: string | null
          function_name: string
          id?: string
          ip_hash?: string | null
          meta?: Json
          ok: boolean
          status_code: number
        }
        Update: {
          created_at?: string
          duration_ms?: number
          error?: string | null
          function_name?: string
          id?: string
          ip_hash?: string | null
          meta?: Json
          ok?: boolean
          status_code?: number
        }
        Relationships: []
      }
      edge_rate_limits: {
        Row: {
          rate_key: string
          request_count: number
          updated_at: string
          window_start: string
        }
        Insert: {
          rate_key: string
          request_count?: number
          updated_at?: string
          window_start?: string
        }
        Update: {
          rate_key?: string
          request_count?: number
          updated_at?: string
          window_start?: string
        }
        Relationships: []
      }
      guest_leads: {
        Row: {
          budget_range: string
          category: string
          company_name: string | null
          created_at: string
          description: string
          email: string
          full_name: string
          id: string
          is_company: boolean
          phone: string | null
          source: string
          start_time: string
          title: string
        }
        Insert: {
          budget_range: string
          category: string
          company_name?: string | null
          created_at?: string
          description: string
          email: string
          full_name: string
          id?: string
          is_company?: boolean
          phone?: string | null
          source?: string
          start_time: string
          title: string
        }
        Update: {
          budget_range?: string
          category?: string
          company_name?: string | null
          created_at?: string
          description?: string
          email?: string
          full_name?: string
          id?: string
          is_company?: boolean
          phone?: string | null
          source?: string
          start_time?: string
          title?: string
        }
        Relationships: []
      }
      guest_offer_email_queue: {
        Row: {
          attempts: number
          created_at: string
          guest_lead_id: string
          id: string
          last_error: string | null
          offer_id: string
          project_id: string
          sent_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          guest_lead_id: string
          id?: string
          last_error?: string | null
          offer_id: string
          project_id: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          guest_lead_id?: string
          id?: string
          last_error?: string | null
          offer_id?: string
          project_id?: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guest_offer_email_queue_guest_lead_id_fkey"
            columns: ["guest_lead_id"]
            isOneToOne: false
            referencedRelation: "guest_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guest_offer_email_queue_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: true
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guest_offer_email_queue_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      guides: {
        Row: {
          category: string | null
          content: string
          description: string
          id: string
          is_published: boolean | null
          published_at: string | null
          reading_time_minutes: number | null
          slug: string
          title: string
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          content: string
          description: string
          id?: string
          is_published?: boolean | null
          published_at?: string | null
          reading_time_minutes?: number | null
          slug: string
          title: string
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          content?: string
          description?: string
          id?: string
          is_published?: boolean | null
          published_at?: string | null
          reading_time_minutes?: number | null
          slug?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      lead_refund_requests: {
        Row: {
          admin_note: string | null
          created_at: string
          credit_refunded: boolean
          details: string | null
          id: string
          project_id: string
          reason: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          supplier_id: string
          unlocked_lead_id: string
          updated_at: string
        }
        Insert: {
          admin_note?: string | null
          created_at?: string
          credit_refunded?: boolean
          details?: string | null
          id?: string
          project_id: string
          reason: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          supplier_id: string
          unlocked_lead_id: string
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          credit_refunded?: boolean
          details?: string | null
          id?: string
          project_id?: string
          reason?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          supplier_id?: string
          unlocked_lead_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_refund_requests_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_refund_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_refund_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_refund_requests_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_refund_requests_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_refund_requests_unlocked_lead_id_fkey"
            columns: ["unlocked_lead_id"]
            isOneToOne: false
            referencedRelation: "unlocked_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          created_at: string | null
          id: string
          is_read: boolean
          project_id: string
          receiver_id: string
          sender_id: string
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          is_read?: boolean
          project_id: string
          receiver_id: string
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          is_read?: boolean
          project_id?: string
          receiver_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_subscribers: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          id: string
          source: string | null
          unsubscribed_at: string | null
        }
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          id?: string
          source?: string | null
          unsubscribed_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          source?: string | null
          unsubscribed_at?: string | null
        }
        Relationships: []
      }
      notification_email_queue: {
        Row: {
          attempts: number
          created_at: string
          id: string
          last_error: string | null
          notification_id: string
          send_after: string
          sent_at: string | null
          status: string
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          id?: string
          last_error?: string | null
          notification_id: string
          send_after?: string
          sent_at?: string | null
          status?: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          id?: string
          last_error?: string | null
          notification_id?: string
          send_after?: string
          sent_at?: string | null
          status?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_email_queue_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: true
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_email_queue_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_email_queue_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string | null
          id: string
          is_read: boolean | null
          link: string | null
          message: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          link?: string | null
          message?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          link?: string | null
          message?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_revisions: {
        Row: {
          attachment_url: string | null
          created_at: string
          delivery_weeks: number | null
          description: string
          offer_id: string
          payment_plan: string | null
          price: number
          revision: number
          title: string
        }
        Insert: {
          attachment_url?: string | null
          created_at: string
          delivery_weeks?: number | null
          description: string
          offer_id: string
          payment_plan?: string | null
          price: number
          revision: number
          title: string
        }
        Update: {
          attachment_url?: string | null
          created_at?: string
          delivery_weeks?: number | null
          description?: string
          offer_id?: string
          payment_plan?: string | null
          price?: number
          revision?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_revisions_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      offers: {
        Row: {
          attachment_url: string | null
          created_at: string | null
          delivery_weeks: number | null
          description: string
          id: string
          payment_plan: string | null
          price: number
          project_id: string
          revision: number
          status: string | null
          supplier_id: string
          title: string
        }
        Insert: {
          attachment_url?: string | null
          created_at?: string | null
          delivery_weeks?: number | null
          description: string
          id?: string
          payment_plan?: string | null
          price: number
          project_id: string
          revision?: number
          status?: string | null
          supplier_id: string
          title: string
        }
        Update: {
          attachment_url?: string | null
          created_at?: string | null
          delivery_weeks?: number | null
          description?: string
          id?: string
          payment_plan?: string | null
          price?: number
          project_id?: string
          revision?: number
          status?: string | null
          supplier_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "offers_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      page_views: {
        Row: {
          created_at: string
          device_type: string | null
          id: string
          path: string
          referrer: string | null
          session_id: string
        }
        Insert: {
          created_at?: string
          device_type?: string | null
          id?: string
          path: string
          referrer?: string | null
          session_id: string
        }
        Update: {
          created_at?: string
          device_type?: string | null
          id?: string
          path?: string
          referrer?: string | null
          session_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          city: string | null
          company_name: string | null
          created_at: string | null
          email: string | null
          full_name: string | null
          id: string
          is_bankid_verified: boolean | null
          is_phone_verified: boolean | null
          phone: string | null
          role: string
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          city?: string | null
          company_name?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          is_bankid_verified?: boolean | null
          is_phone_verified?: boolean | null
          phone?: string | null
          role: string
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          city?: string | null
          company_name?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          is_bankid_verified?: boolean | null
          is_phone_verified?: boolean | null
          phone?: string | null
          role?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      project_agreement_events: {
        Row: {
          action: string
          actor_id: string
          agreement_id: string
          content: Json
          created_at: string
          id: number
          revision: number
        }
        Insert: {
          action: string
          actor_id: string
          agreement_id: string
          content: Json
          created_at?: string
          id?: never
          revision: number
        }
        Update: {
          action?: string
          actor_id?: string
          agreement_id?: string
          content?: Json
          created_at?: string
          id?: never
          revision?: number
        }
        Relationships: [
          {
            foreignKeyName: "project_agreement_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_agreement_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_agreement_events_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "project_agreements"
            referencedColumns: ["id"]
          },
        ]
      }
      project_agreements: {
        Row: {
          buyer_id: string
          content: Json
          created_at: string
          id: string
          offer_id: string
          project_id: string
          revision: number
          supplier_id: string
          updated_at: string
        }
        Insert: {
          buyer_id: string
          content: Json
          created_at?: string
          id?: string
          offer_id: string
          project_id: string
          revision?: number
          supplier_id: string
          updated_at?: string
        }
        Update: {
          buyer_id?: string
          content?: Json
          created_at?: string
          id?: string
          offer_id?: string
          project_id?: string
          revision?: number
          supplier_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_agreements_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_agreements_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_agreements_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: true
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_agreements_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_agreements_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_agreements_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      project_attribution: {
        Row: {
          created_at: string
          first_touch: Json | null
          latest_touch: Json | null
          project_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          first_touch?: Json | null
          latest_touch?: Json | null
          project_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          first_touch?: Json | null
          latest_touch?: Json | null
          project_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_attribution_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_outcomes: {
        Row: {
          actual_value_sek: number | null
          buyer_id: string
          comment: string | null
          created_at: string
          id: string
          outcome: string
          project_id: string
          selected_offer_id: string | null
          selected_supplier_id: string | null
          updated_at: string
        }
        Insert: {
          actual_value_sek?: number | null
          buyer_id: string
          comment?: string | null
          created_at?: string
          id?: string
          outcome: string
          project_id: string
          selected_offer_id?: string | null
          selected_supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          actual_value_sek?: number | null
          buyer_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          outcome?: string
          project_id?: string
          selected_offer_id?: string | null
          selected_supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_outcomes_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_outcomes_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_outcomes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_outcomes_selected_offer_id_fkey"
            columns: ["selected_offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_outcomes_selected_supplier_id_fkey"
            columns: ["selected_supplier_id"]
            isOneToOne: false
            referencedRelation: "public_agency_directory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_outcomes_selected_supplier_id_fkey"
            columns: ["selected_supplier_id"]
            isOneToOne: false
            referencedRelation: "public_supplier_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_outcomes_selected_supplier_id_fkey"
            columns: ["selected_supplier_id"]
            isOneToOne: false
            referencedRelation: "supplier_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          budget_range: string | null
          buyer_id: string | null
          category: string
          city: string | null
          created_at: string | null
          description: string
          guest_lead_id: string | null
          id: string
          is_company: boolean | null
          max_offers: number | null
          offer_count: number | null
          start_time: string | null
          status: string | null
          title: string
          updated_at: string | null
          view_count: number | null
        }
        Insert: {
          budget_range?: string | null
          buyer_id?: string | null
          category: string
          city?: string | null
          created_at?: string | null
          description: string
          guest_lead_id?: string | null
          id?: string
          is_company?: boolean | null
          max_offers?: number | null
          offer_count?: number | null
          start_time?: string | null
          status?: string | null
          title: string
          updated_at?: string | null
          view_count?: number | null
        }
        Update: {
          budget_range?: string | null
          buyer_id?: string | null
          category?: string
          city?: string | null
          created_at?: string | null
          description?: string
          guest_lead_id?: string | null
          id?: string
          is_company?: boolean | null
          max_offers?: number | null
          offer_count?: number | null
          start_time?: string | null
          status?: string | null
          title?: string
          updated_at?: string | null
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_guest_lead_id_fkey"
            columns: ["guest_lead_id"]
            isOneToOne: false
            referencedRelation: "guest_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      prospecting_campaigns: {
        Row: {
          admin_id: string
          created_at: string
          error_message: string | null
          id: string
          industry: string | null
          location: string
          name: string
          need_type: string
          query: string
          result_limit: number
          source_provider: string
          status: string
          updated_at: string
        }
        Insert: {
          admin_id: string
          created_at?: string
          error_message?: string | null
          id?: string
          industry?: string | null
          location?: string
          name: string
          need_type?: string
          query: string
          result_limit?: number
          source_provider?: string
          status?: string
          updated_at?: string
        }
        Update: {
          admin_id?: string
          created_at?: string
          error_message?: string | null
          id?: string
          industry?: string | null
          location?: string
          name?: string
          need_type?: string
          query?: string
          result_limit?: number
          source_provider?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      prospecting_leads: {
        Row: {
          approval_status: string
          approved_at: string | null
          approved_by: string | null
          campaign_id: string
          city: string | null
          company_intelligence: Json
          company_name: string
          contact_email: string | null
          contact_first_name: string | null
          contact_last_name: string | null
          contact_page_url: string | null
          contact_title: string | null
          contacted_at: string | null
          created_at: string
          deal_value_sek: number | null
          description: string | null
          domain: string
          export_count: number
          fit_reason: string | null
          fit_score: number
          id: string
          industry: string | null
          intelligence_source: string | null
          intelligence_updated_at: string | null
          last_exported_at: string | null
          linkedin_url: string | null
          next_action: string | null
          next_action_at: string | null
          observed_signals: Json
          outreach_body: string | null
          outreach_note: string | null
          outreach_subject: string | null
          provider_lead_id: string | null
          qualified_at: string | null
          reply_note: string | null
          source_provider: string
          source_url: string
          status: string
          updated_at: string
          website_url: string
        }
        Insert: {
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          campaign_id: string
          city?: string | null
          company_intelligence?: Json
          company_name: string
          contact_email?: string | null
          contact_first_name?: string | null
          contact_last_name?: string | null
          contact_page_url?: string | null
          contact_title?: string | null
          contacted_at?: string | null
          created_at?: string
          deal_value_sek?: number | null
          description?: string | null
          domain: string
          export_count?: number
          fit_reason?: string | null
          fit_score?: number
          id?: string
          industry?: string | null
          intelligence_source?: string | null
          intelligence_updated_at?: string | null
          last_exported_at?: string | null
          linkedin_url?: string | null
          next_action?: string | null
          next_action_at?: string | null
          observed_signals?: Json
          outreach_body?: string | null
          outreach_note?: string | null
          outreach_subject?: string | null
          provider_lead_id?: string | null
          qualified_at?: string | null
          reply_note?: string | null
          source_provider?: string
          source_url: string
          status?: string
          updated_at?: string
          website_url: string
        }
        Update: {
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          campaign_id?: string
          city?: string | null
          company_intelligence?: Json
          company_name?: string
          contact_email?: string | null
          contact_first_name?: string | null
          contact_last_name?: string | null
          contact_page_url?: string | null
          contact_title?: string | null
          contacted_at?: string | null
          created_at?: string
          deal_value_sek?: number | null
          description?: string | null
          domain?: string
          export_count?: number
          fit_reason?: string | null
          fit_score?: number
          id?: string
          industry?: string | null
          intelligence_source?: string | null
          intelligence_updated_at?: string | null
          last_exported_at?: string | null
          linkedin_url?: string | null
          next_action?: string | null
          next_action_at?: string | null
          observed_signals?: Json
          outreach_body?: string | null
          outreach_note?: string | null
          outreach_subject?: string | null
          provider_lead_id?: string | null
          qualified_at?: string | null
          reply_note?: string | null
          source_provider?: string
          source_url?: string
          status?: string
          updated_at?: string
          website_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "prospecting_leads_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "prospecting_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          created_at: string | null
          credits_awarded: boolean | null
          id: string
          referred_email: string
          referred_id: string | null
          referrer_id: string
          status: string
        }
        Insert: {
          created_at?: string | null
          credits_awarded?: boolean | null
          id?: string
          referred_email: string
          referred_id?: string | null
          referrer_id: string
          status?: string
        }
        Update: {
          created_at?: string | null
          credits_awarded?: boolean | null
          id?: string
          referred_email?: string
          referred_id?: string | null
          referrer_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_referred_id_fkey"
            columns: ["referred_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referred_id_fkey"
            columns: ["referred_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          buyer_id: string
          comment: string | null
          created_at: string | null
          id: string
          project_id: string
          rating: number
          supplier_id: string
        }
        Insert: {
          buyer_id: string
          comment?: string | null
          created_at?: string | null
          id?: string
          project_id: string
          rating: number
          supplier_id: string
        }
        Update: {
          buyer_id?: string
          comment?: string | null
          created_at?: string | null
          id?: string
          project_id?: string
          rating?: number
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stripe_events: {
        Row: {
          amount_sek: number | null
          created_at: string | null
          credits_added: number | null
          event_type: string
          id: string
          plan: string | null
          stripe_event_id: string
          supplier_id: string | null
        }
        Insert: {
          amount_sek?: number | null
          created_at?: string | null
          credits_added?: number | null
          event_type: string
          id?: string
          plan?: string | null
          stripe_event_id: string
          supplier_id?: string | null
        }
        Update: {
          amount_sek?: number | null
          created_at?: string | null
          credits_added?: number | null
          event_type?: string
          id?: string
          plan?: string | null
          stripe_event_id?: string
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stripe_events_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stripe_events_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_lead_alert_queue: {
        Row: {
          attempts: number
          created_at: string
          id: string
          last_error: string | null
          project_id: string
          sent_at: string | null
          status: string
          supplier_id: string
          updated_at: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          id?: string
          last_error?: string | null
          project_id: string
          sent_at?: string | null
          status?: string
          supplier_id: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          id?: string
          last_error?: string | null
          project_id?: string
          sent_at?: string | null
          status?: string
          supplier_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_lead_alert_queue_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_lead_alert_queue_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "public_agency_directory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_lead_alert_queue_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "public_supplier_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_lead_alert_queue_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "supplier_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_notifications: {
        Row: {
          body: string
          created_at: string
          dedup_key: string | null
          id: string
          project_id: string | null
          read_at: string | null
          supplier_id: string
          title: string
          type: string
        }
        Insert: {
          body: string
          created_at?: string
          dedup_key?: string | null
          id?: string
          project_id?: string | null
          read_at?: string | null
          supplier_id: string
          title: string
          type?: string
        }
        Update: {
          body?: string
          created_at?: string
          dedup_key?: string | null
          id?: string
          project_id?: string | null
          read_at?: string | null
          supplier_id?: string
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_notifications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_offer_followups: {
        Row: {
          created_at: string
          follow_up_at: string | null
          next_action: string | null
          offer_id: string
          private_note: string | null
          supplier_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          follow_up_at?: string | null
          next_action?: string | null
          offer_id: string
          private_note?: string | null
          supplier_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          follow_up_at?: string | null
          next_action?: string | null
          offer_id?: string
          private_note?: string | null
          supplier_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_offer_followups_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: true
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_offer_followups_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_offer_followups_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_profiles: {
        Row: {
          avg_rating: number | null
          bio: string | null
          campaign_code: string | null
          categories: string[] | null
          completed_projects: number | null
          contact_avatar_url: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          cover_url: string | null
          created_at: string | null
          credit_check_at: string | null
          credit_check_passed: boolean | null
          has_fskatt: boolean | null
          has_fskatt_verified_at: string | null
          id: string
          is_featured: boolean | null
          is_verified: boolean | null
          lead_alert_emails: boolean
          lead_credits: number | null
          logo_url: string | null
          org_number: string | null
          plan: string | null
          portfolio_urls: string[] | null
          referral_code: string | null
          referred_by: string | null
          review_count: number | null
          services: string[] | null
          slug: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          trial_ends_at: string | null
          trial_leads_used: number | null
          website_url: string | null
        }
        Insert: {
          avg_rating?: number | null
          bio?: string | null
          campaign_code?: string | null
          categories?: string[] | null
          completed_projects?: number | null
          contact_avatar_url?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          cover_url?: string | null
          created_at?: string | null
          credit_check_at?: string | null
          credit_check_passed?: boolean | null
          has_fskatt?: boolean | null
          has_fskatt_verified_at?: string | null
          id: string
          is_featured?: boolean | null
          is_verified?: boolean | null
          lead_alert_emails?: boolean
          lead_credits?: number | null
          logo_url?: string | null
          org_number?: string | null
          plan?: string | null
          portfolio_urls?: string[] | null
          referral_code?: string | null
          referred_by?: string | null
          review_count?: number | null
          services?: string[] | null
          slug: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          trial_ends_at?: string | null
          trial_leads_used?: number | null
          website_url?: string | null
        }
        Update: {
          avg_rating?: number | null
          bio?: string | null
          campaign_code?: string | null
          categories?: string[] | null
          completed_projects?: number | null
          contact_avatar_url?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          cover_url?: string | null
          created_at?: string | null
          credit_check_at?: string | null
          credit_check_passed?: boolean | null
          has_fskatt?: boolean | null
          has_fskatt_verified_at?: string | null
          id?: string
          is_featured?: boolean | null
          is_verified?: boolean | null
          lead_alert_emails?: boolean
          lead_credits?: number | null
          logo_url?: string | null
          org_number?: string | null
          plan?: string | null
          portfolio_urls?: string[] | null
          referral_code?: string | null
          referred_by?: string | null
          review_count?: number | null
          services?: string[] | null
          slug?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          trial_ends_at?: string | null
          trial_leads_used?: number | null
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_profiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_profiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      unlocked_leads: {
        Row: {
          created_at: string | null
          credit_charged: boolean
          hold_until: string
          id: string
          project_id: string
          supplier_id: string
          used_trial_credit: boolean | null
        }
        Insert: {
          created_at?: string | null
          credit_charged?: boolean
          hold_until?: string
          id?: string
          project_id: string
          supplier_id: string
          used_trial_credit?: boolean | null
        }
        Update: {
          created_at?: string | null
          credit_charged?: boolean
          hold_until?: string
          id?: string
          project_id?: string
          supplier_id?: string
          used_trial_credit?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "unlocked_leads_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unlocked_leads_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unlocked_leads_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      marketplace_category_health: {
        Row: {
          active_suppliers: number | null
          category: string | null
          health_status: string | null
          open_projects: number | null
        }
        Relationships: []
      }
      public_agency_directory: {
        Row: {
          avatar_url: string | null
          avg_rating: number | null
          bio: string | null
          categories: string[] | null
          city: string | null
          company_name: string | null
          completed_projects: number | null
          contact_email: string | null
          contact_name: string | null
          cover_url: string | null
          credit_check_passed: boolean | null
          full_name: string | null
          has_fskatt: boolean | null
          id: string | null
          is_featured: boolean | null
          is_verified: boolean | null
          logo_url: string | null
          org_number: string | null
          portfolio_urls: string[] | null
          review_count: number | null
          services: string[] | null
          slug: string | null
          website_url: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_profiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_profiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      public_profiles: {
        Row: {
          avatar_url: string | null
          city: string | null
          company_name: string | null
          full_name: string | null
          id: string | null
          role: string | null
        }
        Insert: {
          avatar_url?: string | null
          city?: string | null
          company_name?: string | null
          full_name?: string | null
          id?: string | null
          role?: string | null
        }
        Update: {
          avatar_url?: string | null
          city?: string | null
          company_name?: string | null
          full_name?: string | null
          id?: string | null
          role?: string | null
        }
        Relationships: []
      }
      public_supplier_profiles: {
        Row: {
          avg_rating: number | null
          bio: string | null
          categories: string[] | null
          completed_projects: number | null
          contact_avatar_url: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          cover_url: string | null
          created_at: string | null
          credit_check_at: string | null
          credit_check_passed: boolean | null
          has_fskatt: boolean | null
          has_fskatt_verified_at: string | null
          id: string | null
          is_featured: boolean | null
          is_verified: boolean | null
          logo_url: string | null
          org_number: string | null
          portfolio_urls: string[] | null
          review_count: number | null
          services: string[] | null
          slug: string | null
          website_url: string | null
        }
        Insert: {
          avg_rating?: number | null
          bio?: string | null
          categories?: string[] | null
          completed_projects?: number | null
          contact_avatar_url?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          cover_url?: string | null
          created_at?: string | null
          credit_check_at?: string | null
          credit_check_passed?: boolean | null
          has_fskatt?: boolean | null
          has_fskatt_verified_at?: string | null
          id?: string | null
          is_featured?: boolean | null
          is_verified?: boolean | null
          logo_url?: string | null
          org_number?: string | null
          portfolio_urls?: string[] | null
          review_count?: number | null
          services?: string[] | null
          slug?: string | null
          website_url?: string | null
        }
        Update: {
          avg_rating?: number | null
          bio?: string | null
          categories?: string[] | null
          completed_projects?: number | null
          contact_avatar_url?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          cover_url?: string | null
          created_at?: string | null
          credit_check_at?: string | null
          credit_check_passed?: boolean | null
          has_fskatt?: boolean | null
          has_fskatt_verified_at?: string | null
          id?: string | null
          is_featured?: boolean | null
          is_verified?: boolean | null
          logo_url?: string | null
          org_number?: string | null
          portfolio_urls?: string[] | null
          review_count?: number | null
          services?: string[] | null
          slug?: string | null
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_profiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_profiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      admin_edge_function_summary: {
        Args: { p_names: string[]; p_since: string }
        Returns: {
          avg_ms: number
          errors: number
          function_name: string
          last_run: string
          median_ms: number
          p95_ms: number
          total: number
        }[]
      }
      agency_portal_payload: {
        Args: { p_id: string; p_owner: boolean }
        Returns: Json
      }
      agency_portal_text: {
        Args: {
          p_data: Json
          p_key: string
          p_label: string
          p_max: number
          p_optional?: boolean
        }
        Returns: string
      }
      apply_stripe_purchase_event: {
        Args: {
          p_amount_sek?: number
          p_event_id: string
          p_event_type: string
          p_purchase_type: string
          p_subscription_id?: string
          p_supplier_id: string
        }
        Returns: boolean
      }
      apply_stripe_subscription_state: {
        Args: {
          p_active: boolean
          p_event_id: string
          p_event_type: string
          p_subscription_id?: string
          p_supplier_id: string
        }
        Returns: boolean
      }
      change_agency_portal: {
        Args: {
          p_action: string
          p_data?: Json
          p_expected_revision: number
          p_id: string
          p_token?: string
        }
        Returns: Json
      }
      chat_display_name: { Args: { p_user_id: string }; Returns: string }
      claim_guest_projects: { Args: never; Returns: number }
      close_project_without_offer: {
        Args: { p_project_id: string }
        Returns: string
      }
      consume_edge_rate_limit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number }
        Returns: boolean
      }
      create_agency_portal: {
        Args: { p_data: Json; p_id: string; p_source_offer_id?: string }
        Returns: Json
      }
      create_guest_project: {
        Args: {
          p_budget_range: string
          p_category: string
          p_company_name: string
          p_description: string
          p_email: string
          p_full_name: string
          p_is_company: boolean
          p_phone: string
          p_source?: string
          p_start_time: string
          p_title: string
        }
        Returns: {
          lead_id: string
          project_id: string
        }[]
      }
      decide_project_offer: {
        Args: { p_decision: string; p_offer_id: string }
        Returns: string
      }
      decide_project_offer_version: {
        Args: { p_decision: string; p_expected_revision: number; p_offer_id: string }
        Returns: string
      }
      get_agency_portal: {
        Args: { p_id?: string; p_token?: string }
        Returns: Json
      }
      get_buyer_project_offers: {
        Args: { p_project_id: string }
        Returns: Json
      }
      get_chat_party: {
        Args: { p_other_id: string; p_project_id: string }
        Returns: Json
      }
      get_my_conversations: {
        Args: never
        Returns: {
          last_at: string
          last_from_me: boolean
          last_message: string
          other_id: string
          other_name: string
          project_id: string
          project_title: string
          unread_count: number
        }[]
      }
      get_offer_revisions: {
        Args: { p_offer_id: string }
        Returns: Json
      }
      get_project_agreement: {
        Args: { p_offer_id: string; p_project_id: string }
        Returns: Json
      }
      get_project_slot_summary: {
        Args: { p_project_ids: string[] }
        Returns: {
          max_offers: number
          my_reserved_until: string
          offer_count: number
          project_id: string
          slots_taken: number
        }[]
      }
      get_public_agencies: {
        Args: never
        Returns: {
          avatar_url: string
          avg_rating: number
          bio: string
          categories: string[]
          city: string
          company_name: string
          completed_projects: number
          cover_url: string
          created_at: string
          id: string
          is_verified: boolean
          logo_url: string
          portfolio_urls: string[]
          review_count: number
          services: string[]
          slug: string
          website_url: string
        }[]
      }
      get_unlocked_project_contact: {
        Args: { p_project_id: string }
        Returns: Json
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_project_chat_pair: {
        Args: { p_a: string; p_b: string; p_project_id: string }
        Returns: boolean
      }
      is_reviewable_engagement: {
        Args: { p_project_id: string; p_supplier_id: string }
        Returns: boolean
      }
      list_agency_portals: { Args: never; Returns: Json }
      normalize_agreement_delivery_plan: {
        Args: { p_plan: Json }
        Returns: Json
      }
      notify_expiring_offer_slots: { Args: never; Returns: number }
      notify_unanswered_unlocks: {
        Args: { p_message: string; p_project_id: string; p_title: string }
        Returns: number
      }
      offer_slot_hold: { Args: { p_paid: boolean }; Returns: string }
      project_has_agency_activity: {
        Args: { p_project_id: string }
        Returns: boolean
      }
      project_slots_taken: {
        Args: { p_except_supplier?: string; p_project_id: string }
        Returns: number
      }
      report_project_outcome: {
        Args: {
          p_actual_value_sek?: number
          p_comment?: string
          p_outcome: string
          p_project_id: string
          p_selected_offer_id?: string
        }
        Returns: {
          actual_value_sek: number | null
          buyer_id: string
          comment: string | null
          created_at: string
          id: string
          outcome: string
          project_id: string
          selected_offer_id: string | null
          selected_supplier_id: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "project_outcomes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      request_lead_refund: {
        Args: { p_details?: string; p_project_id: string; p_reason: string }
        Returns: string
      }
      review_lead_refund_request: {
        Args: {
          p_admin_note?: string
          p_decision: string
          p_request_id: string
        }
        Returns: Json
      }
      revise_project_offer: {
        Args: {
          p_delivery_weeks: number | null
          p_description: string
          p_expected_revision: number
          p_offer_id: string
          p_payment_plan: string | null
          p_price: number
          p_title: string
        }
        Returns: number
      }
      sanitize_attribution_touch: { Args: { p: Json }; Returns: Json }
      save_project_attribution: {
        Args: { p_first: Json; p_latest: Json; p_project_id: string }
        Returns: undefined
      }
      send_offer_decision_reminders: { Args: never; Returns: number }
      submit_project_offer: {
        Args: {
          p_attachment_url?: string
          p_delivery_weeks?: number
          p_description: string
          p_payment_plan?: string
          p_price: number
          p_project_id: string
          p_title: string
        }
        Returns: string
      }
      supplier_holds_offer_slot: {
        Args: { p_project_id: string; p_supplier_id: string }
        Returns: boolean
      }
      swedish_count: { Args: { n: number }; Returns: string }
      swedish_datetime: { Args: { p_at: string }; Returns: string }
      unlock_project_for_supplier: {
        Args: { p_project_id: string }
        Returns: Json
      }
      update_project_agreement: {
        Args: {
          p_action: string
          p_delivery_plan?: Json
          p_expected_revision?: number
          p_offer_id: string
          p_scope?: string
          p_special_terms?: string
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
