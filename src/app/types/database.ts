export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type UserRole = 'super_admin' | 'institution_admin' | 'teacher' | 'pending_teacher' | 'student';
export type EnvId = 'linux' | 'macos' | 'windows';

// Sprint 2.C (THI-295) — support_tickets enums (migration 028 CHECK constraints).
export type SupportTicketType = 'bug' | 'suggestion' | 'question';
export type SupportTicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string | null;
          created_at: string;
          role: UserRole;
          display_name: string | null;
          bio: string | null;
          preferred_env: EnvId | null;
          sector: string | null;
          institution_id: string | null;
          role_requested_at: string | null;
          /** Note left with a teacher request (≤ 300 chars, migration 038). */
          teacher_request_note: string | null;
          age_confirmed_at: string | null;
        };
        Insert: {
          id: string;
          username?: string | null;
          created_at?: string;
          role?: UserRole;
          display_name?: string | null;
          bio?: string | null;
          preferred_env?: EnvId | null;
          sector?: string | null;
          institution_id?: string | null;
          role_requested_at?: string | null;
          teacher_request_note?: string | null;
          age_confirmed_at?: string | null;
        };
        Update: {
          id?: string;
          username?: string | null;
          created_at?: string;
          role?: UserRole;
          display_name?: string | null;
          bio?: string | null;
          preferred_env?: EnvId | null;
          sector?: string | null;
          institution_id?: string | null;
          role_requested_at?: string | null;
          teacher_request_note?: string | null;
          age_confirmed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'profiles_institution_id_fkey';
            columns: ['institution_id'];
            isOneToOne: false;
            referencedRelation: 'institutions';
            referencedColumns: ['id'];
          }
        ];
      };
      progress: {
        Row: {
          user_id: string;
          lesson_id: string;
          completed: boolean;
          completed_at: string | null;
          score: number | null;
          /** Set by « Recommencer à zéro »: done once, to do again (migration 049). */
          archived_at: string | null;
        };
        Insert: {
          user_id: string;
          lesson_id: string;
          completed?: boolean;
          completed_at?: string | null;
          score?: number | null;
          archived_at?: string | null;
        };
        Update: {
          user_id?: string;
          lesson_id?: string;
          completed?: boolean;
          completed_at?: string | null;
          score?: number | null;
          archived_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'progress_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      institutions: {
        Row: {
          id: string;
          name: string;
          domain_whitelist: string[] | null;
          admin_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          domain_whitelist?: string[] | null;
          admin_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          domain_whitelist?: string[] | null;
          admin_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'institutions_admin_id_fkey';
            columns: ['admin_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      classes: {
        Row: {
          id: string;
          name: string;
          /** Null when the teacher left the school: the class stays, archived (migration 060). */
          teacher_id: string | null;
          institution_id: string | null;
          created_at: string;
          /**
           * Unique 12-char hex code (48 bits entropy via gen_random_bytes(6)).
           * Auto-generated on INSERT via trigger `set_invitation_code_before_insert`.
           * Used by `join_class_by_code()` RPC for atomic student enrollment.
           * THI-235 Sprint 2.A étape 1 (migrations 016/017/018/019).
           */
          invitation_code: string;
          /** Set when the teacher closes the class: its code no longer joins (migration 038). */
          archived_at: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          teacher_id: string;
          institution_id?: string | null;
          created_at?: string;
          // invitation_code is NOT exposed in Insert: migration 020 hardens the
          // trigger to ALWAYS regenerate, ignoring any client-supplied value
          // (security-auditor H2 — prevent client-forced reduced-entropy codes).
          // For test fixtures needing a fixed code, INSERT then UPDATE.
        };
        Update: {
          id?: string;
          name?: string;
          teacher_id?: string;
          institution_id?: string | null;
          created_at?: string;
          // invitation_code: only through regenerate_invitation_code() (migration 038
          // trigger refuses a direct UPDATE).
          archived_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'classes_teacher_id_fkey';
            columns: ['teacher_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'classes_institution_id_fkey';
            columns: ['institution_id'];
            isOneToOne: false;
            referencedRelation: 'institutions';
            referencedColumns: ['id'];
          }
        ];
      };
      /** Migration 040 — a career path given as homework to a class. Closed, never deleted. */
      class_assignments: {
        Row: {
          id: string;
          class_id: string;
          path_slug: string;
          due_on: string | null;
          note: string | null;
          created_at: string;
          archived_at: string | null;
        };
        Insert: {
          id?: string;
          class_id: string;
          path_slug: string;
          due_on?: string | null;
          note?: string | null;
          created_at?: string;
          archived_at?: string | null;
        };
        Update: {
          due_on?: string | null;
          note?: string | null;
          archived_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'class_assignments_class_id_fkey';
            columns: ['class_id'];
            isOneToOne: false;
            referencedRelation: 'classes';
            referencedColumns: ['id'];
          },
        ];
      };
      /** Migration 043 — the teacher's evaluation of a student in a class. */
      class_evaluations: {
        Row: {
          id: string;
          class_id: string;
          student_id: string;
          /** Null once the account of its author is deleted (migration 060). */
          teacher_id: string | null;
          level: 'acquired' | 'in_progress' | 'not_acquired';
          comment: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          student_id: string;
          teacher_id?: string;
          level: 'acquired' | 'in_progress' | 'not_acquired';
          comment?: string | null;
          updated_at?: string;
        };
        Update: {
          level?: 'acquired' | 'in_progress' | 'not_acquired';
          comment?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'class_evaluations_class_id_fkey';
            columns: ['class_id'];
            isOneToOne: false;
            referencedRelation: 'classes';
            referencedColumns: ['id'];
          },
        ];
      };
      /** Migration 045 — épreuves of the career paths, written only by record_exam_pass. */
      career_exam_results: {
        Row: {
          user_id: string;
          exam_id: string;
          env: string;
          attempt: number;
          passed_at: string;
          passes: number;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      /** Migration 044 — a frozen copy of the lessons the server verified for a learner. */
      certificates: {
        Row: {
          id: string;
          user_id: string;
          holder_name: string;
          lessons: unknown;
          lesson_count: number;
          issued_at: string;
          /** Migration 059. */
          exams: unknown;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      /** Migrations 046/055 — the Moodle registry (RLS: super_admin all, institution_admin reads its own). */
      lti_platforms: {
        Row: {
          id: string;
          label: string;
          institution_id: string | null;
          issuer: string;
          client_id: string;
          auth_login_url: string;
          jwks_url: string;
          auth_token_url: string | null;
          deployment_ids: string[];
          enabled: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          label: string;
          issuer: string;
          client_id: string;
          auth_login_url: string;
          jwks_url: string;
          auth_token_url?: string | null;
          deployment_ids?: string[];
          enabled?: boolean;
          institution_id?: string | null;
        };
        Update: { enabled?: boolean; label?: string; deployment_ids?: string[] };
        Relationships: [];
      };
      /** Migrations 050/052 — the caller's Moodle links (select and delete own; linking goes through link_lti_account). */
      lti_account_links: {
        Row: {
          platform_id: string;
          lti_sub: string;
          user_id: string;
          linked_at: string;
          last_launch_at: string;
          taken_over_at: string | null;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      class_enrollments: {
        Row: {
          class_id: string;
          student_id: string;
          enrolled_at: string;
        };
        Insert: {
          class_id: string;
          student_id: string;
          enrolled_at?: string;
        };
        Update: {
          class_id?: string;
          student_id?: string;
          enrolled_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'class_enrollments_class_id_fkey';
            columns: ['class_id'];
            isOneToOne: false;
            referencedRelation: 'classes';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'class_enrollments_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      security_audit_logs: {
        Row: {
          id: string;
          created_at: string;
          trigger: 'schedule' | 'workflow_dispatch' | 'manual';
          npm_audit_status: 'pass' | 'fail' | 'skipped';
          secrets_scan_status: 'pass' | 'fail' | 'skipped';
          headers_status: 'pass' | 'fail' | 'skipped';
          cookies_status: 'pass' | 'fail' | 'skipped';
          overall_status: 'pass' | 'warning' | 'fail';
          run_url: string | null;
          notes: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          trigger: 'schedule' | 'workflow_dispatch' | 'manual';
          npm_audit_status: 'pass' | 'fail' | 'skipped';
          secrets_scan_status: 'pass' | 'fail' | 'skipped';
          headers_status: 'pass' | 'fail' | 'skipped';
          cookies_status: 'pass' | 'fail' | 'skipped';
          overall_status: 'pass' | 'warning' | 'fail';
          run_url?: string | null;
          notes?: string | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          trigger?: 'schedule' | 'workflow_dispatch' | 'manual';
          npm_audit_status?: 'pass' | 'fail' | 'skipped';
          secrets_scan_status?: 'pass' | 'fail' | 'skipped';
          headers_status?: 'pass' | 'fail' | 'skipped';
          cookies_status?: 'pass' | 'fail' | 'skipped';
          overall_status?: 'pass' | 'warning' | 'fail';
          run_url?: string | null;
          notes?: string | null;
        };
        Relationships: [];
      };
      admin_audit_log: {
        Row: {
          id: string;
          actor_id: string;
          action: string;
          target_type: string;
          target_id: string | null;
          metadata: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_id: string;
          action: string;
          target_type: string;
          target_id?: string | null;
          metadata?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          actor_id?: string;
          action?: string;
          target_type?: string;
          target_id?: string | null;
          metadata?: Json | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'admin_audit_log_actor_id_fkey';
            columns: ['actor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      support_tickets: {
        Row: {
          id: string;
          user_id: string;
          type: SupportTicketType;
          description: string;
          screenshot_url: string | null;
          status: SupportTicketStatus;
          ai_triage_summary: string | null;
          created_at: string;
          resolved_at: string | null;
          resolved_by: string | null;
          notified_at: string | null;
          /** Reply of the super_admin, and what the owner has seen (migration 058). */
          admin_reply: string | null;
          replied_at: string | null;
          owner_update_at: string | null;
          owner_seen_at: string | null;
          has_owner_update: boolean;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: SupportTicketType;
          description: string;
          screenshot_url?: string | null;
          status?: SupportTicketStatus;
          ai_triage_summary?: string | null;
          created_at?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: SupportTicketType;
          description?: string;
          screenshot_url?: string | null;
          status?: SupportTicketStatus;
          ai_triage_summary?: string | null;
          created_at?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          admin_reply?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'support_tickets_resolved_by_fkey';
            columns: ['resolved_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      get_my_role: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      get_my_institution_id: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      claim_support_ticket_notification: {
        Args: { p_ticket_id: string };
        Returns: boolean;
      };
      mark_support_ticket_seen: {
        Args: { p_ticket_id: string; p_seen_until: string };
        Returns: undefined;
      };
      is_teacher_of_class: {
        Args: { p_class_id: string };
        Returns: boolean;
      };
      /**
       * THI-235 Sprint 2.A étape 1 — atomic student enrollment via invitation code.
       * Security definer, trim()-normalizes input, raises 42501 (not authed),
       * 22023 (empty code), 02000 (invalid code). Returns class info + already_enrolled
       * flag for idempotent UX. Consumed by `/app/join?code=XXX` page (étape 3).
       */
      /**
       * Espace enseignement phase 1 (migration 036) — completed lessons of every
       * student of a class. Caller: the class teacher, the institution_admin of
       * the class institution, or super_admin; otherwise 42501. One row per
       * (student, completed lesson); a student with nothing completed appears
       * once with `lesson_id` null. No email, no role.
       */
      get_class_progress: {
        Args: { p_class_id: string };
        Returns: {
          student_id: string;
          display_name: string;
          enrolled_at: string;
          lesson_id: string | null;
          completed_at: string | null;
        }[];
      };
      join_class_by_code: {
        Args: { code: string };
        Returns: {
          class_id: string;
          class_name: string;
          teacher_id: string;
          joined_at: string;
          already_enrolled: boolean;
        }[];
      };
      /**
       * THI-280 Sprint 2.B Étape 3 — institution_admin promotes pending_teacher → teacher
       * within their own institution. SECURITY DEFINER with FOR UPDATE row lock +
       * compare-and-swap UPDATE (race-safe Sourcery review). Raises :
       *  - PERMISSION_DENIED : caller not institution_admin, or cross-institution target
       *  - NOT_FOUND         : target user does not exist
       *  - INVALID_STATE     : target is not in pending_teacher state
       * Inserts admin_audit_log row; migration 026 trigger covers direct PATCH bypass.
       */
      approve_teacher: {
        Args: { target_user_id: string };
        Returns: void;
      };
      /** Migration 038 — same scope rules as approve_teacher; pending_teacher → student, audited. */
      decline_teacher_request: {
        Args: { target_user_id: string };
        Returns: void;
      };
      /** Migration 038 — student → pending_teacher with a 10–300 char note. */
      request_teacher_role: {
        Args: { p_note: string };
        Returns: void;
      };
      /** Migration 038 — pending_teacher → student, by the person themself. */
      cancel_teacher_request: {
        Args: Record<PropertyKey, never>;
        Returns: void;
      };
      /** Migration 060 — super_admin: schools and their admins. */
      list_institutions: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          name: string;
          created_at: string;
          /** Staff code, since migration 062. */
          code?: string | null;
          teachers: number;
          pending: number;
          admins: { id: string; name: string | null; email: string; account_created_at: string }[];
        }[];
      };
      create_institution: { Args: { p_name: string }; Returns: string };
      preview_institution_admin: {
        Args: { p_institution_id: string; p_email: string };
        Returns: { id: string; name: string | null; email: string; role: UserRole; account_created_at: string; last_sign_in_at: string | null; single_sign_in: boolean; providers: string[] };
      };
      name_institution_admin: { Args: { p_institution_id: string; p_email: string; p_account_id: string }; Returns: string };
      revoke_institution_admin: { Args: { p_user_id: string }; Returns: undefined };
      delete_institution: { Args: { p_institution_id: string }; Returns: undefined };
      /** Migration 060 — institution_admin: their own school only. The address of a person shows while they wait. */
      get_my_institution_staff: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          name: string;
          code: string | null;
          pending: { id: string; email: string }[];
          teachers: { id: string; name: string | null; classes: number }[];
          classes_without_teacher: { id: string; name: string; students: number }[];
        };
      };
      renew_staff_code: { Args: Record<PropertyKey, never>; Returns: string };
      remove_institution_teacher: { Args: { p_user_id: string }; Returns: undefined };
      assign_institution_class: { Args: { p_class_id: string; p_teacher_id: string }; Returns: undefined };
      /** Migration 060 — a student asks (note required), an approved teacher without a school joins. */
      join_institution_as_staff: {
        Args: { p_code: string; p_note?: string };
        Returns: { status: 'requested' | 'joined'; institution: string };
      };
      /** Migration 040 — open assignments of the open classes the caller is enrolled in. */
      get_my_assignments: {
        Args: Record<PropertyKey, never>;
        Returns: {
          assignment_id: string;
          class_id: string;
          class_name: string;
          path_slug: string;
          due_on: string | null;
          note: string | null;
          created_at: string;
        }[];
      };
      /** Migration 043 — the caller's evaluations, in the classes they are enrolled in (closed ones included). */
      get_my_evaluations: {
        Args: Record<PropertyKey, never>;
        Returns: {
          class_id: string;
          class_name: string;
          level: 'acquired' | 'in_progress' | 'not_acquired';
          comment: string | null;
          updated_at: string;
        }[];
      };
      /** Migration 053 — what the caller's last Moodle launch says about its course (30 min). */
      get_my_lti_course: {
        Args: Record<PropertyKey, never>;
        Returns: {
          platform_label: string;
          course_role: 'instructor' | 'learner';
          state: 'linked' | 'unlinked' | 'not_a_teacher' | 'elsewhere' | 'not_linked_yet' | 'not_member';
          class_id: string | null;
          class_name: string | null;
        }[];
      };
      /** Migration 053 — the teacher links the course of their last launch to one of their open classes. */
      link_lti_course: {
        Args: { p_class_id: string };
        Returns: { class_id: string; class_name: string }[];
      };
      /** Migration 052 — the caller's Moodle links, with the school's name. */
      get_my_lti_links: {
        Args: Record<PropertyKey, never>;
        Returns: { platform_id: string; platform_label: string; linked_at: string; last_launch_at: string }[];
      };
      /** Migrations 044/059 — freezes the caller's server-verified lessons and passed levels; returns the certificate id. */
      issue_certificate: {
        Args: { p_name: string };
        Returns: string;
      };
      /** Migration 044 — one certificate by its id, for anyone with the link. */
      verify_certificate: {
        Args: { p_id: string };
        Returns: { holder_name: string; issued_at: string; lesson_count: number; lessons: unknown; /** Migration 059. */ exams?: unknown }[];
      };
      /** Migration 038 — the caller's classes, without the invitation code. */
      get_my_classes: {
        Args: Record<PropertyKey, never>;
        Returns: { class_id: string; class_name: string; archived_at: string | null; enrolled_at: string }[];
      };
      /** Migration 038 — new invitation code for a class (its teacher or super_admin). */
      regenerate_invitation_code: {
        Args: { p_class_id: string };
        Returns: string;
      };
      /**
       * THI-234 Phase 9 — cross-user platform aggregates for the Admin Panel
       * (total users, active 7d, lessons completed 30d/total, top 5 lessons).
       * SECURITY DEFINER + internal super_admin gate (raises PERMISSION_DENIED
       * otherwise) + REVOKE public/anon (migration 032). Counts only, no PII.
       */
      admin_platform_stats: {
        Args: Record<PropertyKey, never>;
        Returns: {
          total_users: number;
          active_users_7d: number;
          lessons_completed_30d: number;
          lessons_completed_total: number;
          top_lessons: { lesson_id: string; completions: number }[];
        };
      };
      /**
       * THI-234 Phase 9 (THI-77) — daily completed-lesson counts over the last
       * 365 days for the student activity heatmap. SECURITY DEFINER + super_admin
       * gate + REVOKE public/anon (migration 032). Daily counts only, no PII.
       */
      admin_activity_heatmap: {
        Args: Record<PropertyKey, never>;
        Returns: { day: string; completions: number }[];
      };
      /** Counts a failure of Python or of the Linux machine. Open to anon, keeps no identity (migration 063). */
      report_failure: {
        Args: { p_system: string; p_kind: string; p_place: string; p_browser: string; p_os: string; p_detail?: string };
        Returns: undefined;
      };
      /** The failures of the last 30 days. SECURITY DEFINER + super_admin gate (migration 063). */
      admin_failures: {
        Args: Record<PropertyKey, never>;
        Returns: {
          day: string; system: string; kind: string; place: string; browser: string; os: string; detail: string; times: number;
        }[];
      };
      /** Adds one sign-up that came from a source. Open to anon, keeps no identity (migration 065). */
      count_sign_up: { Args: { p_source: string }; Returns: undefined };
      /** Accounts of the last 8 weeks, and how many came from /reels. SECURITY DEFINER + super_admin gate (migration 065). */
      admin_sign_ups: {
        Args: Record<PropertyKey, never>;
        Returns: { week: string; accounts: number; from_reels: number | null }[];
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}
