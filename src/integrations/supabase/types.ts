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
      dashboard_settings: {
        Row: {
          achievement_from: string | null
          achievement_to: string | null
          created_at: string
          id: string
          leaderboard_from: string | null
          leaderboard_to: string | null
          updated_at: string
          user_id: string
          workouts_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          achievement_from?: string | null
          achievement_to?: string | null
          created_at?: string
          id?: string
          leaderboard_from?: string | null
          leaderboard_to?: string | null
          updated_at?: string
          user_id: string
          workouts_enabled?: boolean
        }
        Update: {
          achievement_from?: string | null
          achievement_to?: string | null
          created_at?: string
          id?: string
          leaderboard_from?: string | null
          leaderboard_to?: string | null
          updated_at?: string
          user_id?: string
          workouts_enabled?: boolean
        }
        Relationships: []
      }
      game_pitches: {
        Row: {
          created_at: string
          game_id: string
          id: string
          inning: number
          is_opponent: boolean
          is_strike: boolean
          opponent_jersey: string | null
          outcome: string | null
          pitcher_id: string | null
          pitcher_name: string
          sequence: number
          team_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_id: string
          id?: string
          inning?: number
          is_opponent?: boolean
          is_strike: boolean
          opponent_jersey?: string | null
          outcome?: string | null
          pitcher_id?: string | null
          pitcher_name: string
          sequence: number
          team_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          game_id?: string
          id?: string
          inning?: number
          is_opponent?: boolean
          is_strike?: boolean
          opponent_jersey?: string | null
          outcome?: string | null
          pitcher_id?: string | null
          pitcher_name?: string
          sequence?: number
          team_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      games: {
        Row: {
          created_at: string
          date: string
          id: string
          notes: string | null
          opponent_name: string | null
          status: string
          team_id: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          notes?: string | null
          opponent_name?: string | null
          status?: string
          team_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          notes?: string | null
          opponent_name?: string | null
          status?: string
          team_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      lineups: {
        Row: {
          batting_order: NonNullable<Json>
          created_at: string
          date: string
          id: string
          notes: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          batting_order?: NonNullable<Json>
          created_at?: string
          date: string
          id?: string
          notes?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          batting_order?: NonNullable<Json>
          created_at?: string
          date?: string
          id?: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      outings: {
        Row: {
          coach_notes: string | null
          created_at: string
          date: string
          event_type: string
          focus: string | null
          game_id: string | null
          id: string
          max_velocity: number | null
          notes: string | null
          pitch_count: number
          pitcher_id: string
          pitcher_name: string
          pitcher_uuid: string | null
          strikes: number | null
          team_id: string | null
          user_id: string | null
          video_1_pitch_type: number | null
          video_1_velocity: number | null
          video_2_pitch_type: number | null
          video_2_velocity: number | null
          video_url: string | null
          video_url_1: string | null
          video_url_2: string | null
        }
        ComputedFields: never
        Insert: {
          coach_notes?: string | null
          created_at?: string
          date: string
          event_type: string
          focus?: string | null
          game_id?: string | null
          id?: string
          max_velocity?: number | null
          notes?: string | null
          pitch_count: number
          pitcher_id: string
          pitcher_name: string
          pitcher_uuid?: string | null
          strikes?: number | null
          team_id?: string | null
          user_id?: string | null
          video_1_pitch_type?: number | null
          video_1_velocity?: number | null
          video_2_pitch_type?: number | null
          video_2_velocity?: number | null
          video_url?: string | null
          video_url_1?: string | null
          video_url_2?: string | null
        }
        Update: {
          coach_notes?: string | null
          created_at?: string
          date?: string
          event_type?: string
          focus?: string | null
          game_id?: string | null
          id?: string
          max_velocity?: number | null
          notes?: string | null
          pitch_count?: number
          pitcher_id?: string
          pitcher_name?: string
          pitcher_uuid?: string | null
          strikes?: number | null
          team_id?: string | null
          user_id?: string | null
          video_1_pitch_type?: number | null
          video_1_velocity?: number | null
          video_2_pitch_type?: number | null
          video_2_velocity?: number | null
          video_url?: string | null
          video_url_1?: string | null
          video_url_2?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "outings_pitcher_uuid_fkey"
            columns: ["pitcher_uuid"]
            isOneToOne: false
            referencedRelation: "pitchers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outings_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      pitch_locations: {
        Row: {
          created_at: string
          id: string
          is_strike: boolean
          outing_id: string
          pitch_number: number
          pitch_type: number
          pitcher_id: string
          team_id: string | null
          user_id: string | null
          x_location: number
          y_location: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_strike?: boolean
          outing_id: string
          pitch_number: number
          pitch_type: number
          pitcher_id: string
          team_id?: string | null
          user_id?: string | null
          x_location: number
          y_location: number
        }
        Update: {
          created_at?: string
          id?: string
          is_strike?: boolean
          outing_id?: string
          pitch_number?: number
          pitch_type?: number
          pitcher_id?: string
          team_id?: string | null
          user_id?: string | null
          x_location?: number
          y_location?: number
        }
        Relationships: [
          {
            foreignKeyName: "pitch_locations_outing_id_fkey"
            columns: ["outing_id"]
            isOneToOne: false
            referencedRelation: "outings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pitch_locations_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      pitcher_stat_snapshots: {
        Row: {
          id: string
          pitcher_id: string
          source_filename: string | null
          stats: NonNullable<Json>
          uploaded_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          pitcher_id: string
          source_filename?: string | null
          stats?: NonNullable<Json>
          uploaded_at?: string
          user_id: string
        }
        Update: {
          id?: string
          pitcher_id?: string
          source_filename?: string | null
          stats?: NonNullable<Json>
          uploaded_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pitcher_stat_snapshots_pitcher_id_fkey"
            columns: ["pitcher_id"]
            isOneToOne: false
            referencedRelation: "pitchers"
            referencedColumns: ["id"]
          },
        ]
      }
      pitchers: {
        Row: {
          active: boolean
          baseball_iq_rating: string | null
          coachability_rating: string | null
          created_at: string
          effort_rating: string | null
          high_impact_arm: boolean
          id: string
          max_weekly_pitches: number
          name: string
          pitch_types: Json | null
          team_id: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          baseball_iq_rating?: string | null
          coachability_rating?: string | null
          created_at?: string
          effort_rating?: string | null
          high_impact_arm?: boolean
          id?: string
          max_weekly_pitches?: number
          name: string
          pitch_types?: Json | null
          team_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          active?: boolean
          baseball_iq_rating?: string | null
          coachability_rating?: string | null
          created_at?: string
          effort_rating?: string | null
          high_impact_arm?: boolean
          id?: string
          max_weekly_pitches?: number
          name?: string
          pitch_types?: Json | null
          team_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pitchers_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      report_cards: {
        Row: {
          coach_context: string | null
          created_at: string
          id: string
          metric_adjustments: NonNullable<Json>
          narrative_areas: string | null
          narrative_strengths: string | null
          narrative_summary: string | null
          period_end: string
          period_start: string
          pitcher_id: string
          position_primary: string | null
          position_support_1: string | null
          position_support_2: string | null
          published: boolean
          published_at: string | null
          snapshot_id: string | null
          tryout_focus: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coach_context?: string | null
          created_at?: string
          id?: string
          metric_adjustments?: NonNullable<Json>
          narrative_areas?: string | null
          narrative_strengths?: string | null
          narrative_summary?: string | null
          period_end: string
          period_start: string
          pitcher_id: string
          position_primary?: string | null
          position_support_1?: string | null
          position_support_2?: string | null
          published?: boolean
          published_at?: string | null
          snapshot_id?: string | null
          tryout_focus?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          coach_context?: string | null
          created_at?: string
          id?: string
          metric_adjustments?: NonNullable<Json>
          narrative_areas?: string | null
          narrative_strengths?: string | null
          narrative_summary?: string | null
          period_end?: string
          period_start?: string
          pitcher_id?: string
          position_primary?: string | null
          position_support_1?: string | null
          position_support_2?: string | null
          published?: boolean
          published_at?: string | null
          snapshot_id?: string | null
          tryout_focus?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_cards_pitcher_id_fkey"
            columns: ["pitcher_id"]
            isOneToOne: false
            referencedRelation: "pitchers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_cards_snapshot_id_fkey"
            columns: ["snapshot_id"]
            isOneToOne: false
            referencedRelation: "pitcher_stat_snapshots"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          created_at: string
          id: string
          role: string
          team_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: string
          team_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
          team_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          achievement_from: string | null
          achievement_to: string | null
          brand_color: string | null
          created_at: string
          design_system: string | null
          id: string
          join_code: string
          leaderboard_from: string | null
          leaderboard_to: string | null
          logo_url: string | null
          name: string
          owner_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          achievement_from?: string | null
          achievement_to?: string | null
          brand_color?: string | null
          created_at?: string
          design_system?: string | null
          id?: string
          join_code?: string
          leaderboard_from?: string | null
          leaderboard_to?: string | null
          logo_url?: string | null
          name: string
          owner_id: string
          updated_at?: string
        }
        Update: {
          achievement_from?: string | null
          achievement_to?: string | null
          brand_color?: string | null
          created_at?: string
          design_system?: string | null
          id?: string
          join_code?: string
          leaderboard_from?: string | null
          leaderboard_to?: string | null
          logo_url?: string | null
          name?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      tournament_pitch_plans: {
        Row: {
          catchers: NonNullable<Json>
          created_at: string
          entries: NonNullable<Json>
          id: string
          notes: string | null
          roster: NonNullable<Json>
          schedule: NonNullable<Json>
          tournament_name: string
          tournament_slug: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          catchers?: NonNullable<Json>
          created_at?: string
          entries?: NonNullable<Json>
          id?: string
          notes?: string | null
          roster?: NonNullable<Json>
          schedule?: NonNullable<Json>
          tournament_name: string
          tournament_slug: string
          updated_at?: string
          user_id: string
        }
        Update: {
          catchers?: NonNullable<Json>
          created_at?: string
          entries?: NonNullable<Json>
          id?: string
          notes?: string | null
          roster?: NonNullable<Json>
          schedule?: NonNullable<Json>
          tournament_name?: string
          tournament_slug?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_approvals: {
        Row: {
          approved_at: string | null
          created_at: string
          email: string
          id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          created_at?: string
          email: string
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          email?: string
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      workout_assignments: {
        Row: {
          attachment_url: string | null
          created_at: string
          description: string | null
          double_points: boolean
          expires_at: string | null
          frequency: number
          id: string
          is_catch_up: boolean
          pitcher_id: string
          requires_photo: boolean
          team_id: string | null
          title: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          attachment_url?: string | null
          created_at?: string
          description?: string | null
          double_points?: boolean
          expires_at?: string | null
          frequency?: number
          id?: string
          is_catch_up?: boolean
          pitcher_id: string
          requires_photo?: boolean
          team_id?: string | null
          title: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          attachment_url?: string | null
          created_at?: string
          description?: string | null
          double_points?: boolean
          expires_at?: string | null
          frequency?: number
          id?: string
          is_catch_up?: boolean
          pitcher_id?: string
          requires_photo?: boolean
          team_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workout_assignments_pitcher_id_fkey"
            columns: ["pitcher_id"]
            isOneToOne: false
            referencedRelation: "pitchers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_assignments_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_completions: {
        Row: {
          assignment_id: string
          created_at: string
          day_of_week: number
          id: string
          notes: string | null
          photo_url: string | null
          pitcher_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          created_at?: string
          day_of_week: number
          id?: string
          notes?: string | null
          photo_url?: string | null
          pitcher_id: string
          week_start: string
        }
        Update: {
          assignment_id?: string
          created_at?: string
          day_of_week?: number
          id?: string
          notes?: string | null
          photo_url?: string | null
          pitcher_id?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_completions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "workout_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_completions_pitcher_id_fkey"
            columns: ["pitcher_id"]
            isOneToOne: false
            referencedRelation: "pitchers"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_team_member: {
        Args: { p_email: string; p_role?: string; p_team_id: string }
        Returns: string
      }
      create_team: { Args: { p_team_name: string }; Returns: string }
      get_my_team_memberships: {
        Args: Record<PropertyKey, never>
        Returns: {
          role: string
          team_id: string
          team_name: string
        }[]
      }
      get_own_team_join_code: { Args: { p_team_id: string }; Returns: string }
      get_public_pitcher: {
        Args: { p_pitcher_id: string }
        Returns: {
          active: boolean
          baseball_iq_rating: string | null
          coachability_rating: string | null
          created_at: string
          effort_rating: string | null
          high_impact_arm: boolean
          id: string
          max_weekly_pitches: number
          name: string
          pitch_types: Json | null
          team_id: string | null
          updated_at: string
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "pitchers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_pitcher_outings: {
        Args: { p_pitcher_id: string }
        Returns: {
          coach_notes: string | null
          created_at: string
          date: string
          event_type: string
          focus: string | null
          game_id: string | null
          id: string
          max_velocity: number | null
          notes: string | null
          pitch_count: number
          pitcher_id: string
          pitcher_name: string
          pitcher_uuid: string | null
          strikes: number | null
          team_id: string | null
          user_id: string | null
          video_1_pitch_type: number | null
          video_1_velocity: number | null
          video_2_pitch_type: number | null
          video_2_velocity: number | null
          video_url: string | null
          video_url_1: string | null
          video_url_2: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "outings"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_pitcher_pitch_locations: {
        Args: { p_pitcher_id: string }
        Returns: {
          created_at: string
          id: string
          is_strike: boolean
          outing_id: string
          pitch_number: number
          pitch_type: number
          pitcher_id: string
          team_id: string | null
          user_id: string | null
          x_location: number
          y_location: number
        }[]
        SetofOptions: {
          from: "*"
          to: "pitch_locations"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_pitcher_workout_assignments: {
        Args: { p_pitcher_id: string }
        Returns: {
          attachment_url: string | null
          created_at: string
          description: string | null
          double_points: boolean
          expires_at: string | null
          frequency: number
          id: string
          is_catch_up: boolean
          pitcher_id: string
          requires_photo: boolean
          team_id: string | null
          title: string
          updated_at: string
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "workout_assignments"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_pitcher_workout_completions: {
        Args: { p_pitcher_id: string }
        Returns: {
          assignment_id: string
          created_at: string
          day_of_week: number
          id: string
          notes: string | null
          photo_url: string | null
          pitcher_id: string
          week_start: string
        }[]
        SetofOptions: {
          from: "*"
          to: "workout_completions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_team_info: {
        Args: { p_team_id: string }
        Returns: {
          achievement_from: string
          achievement_to: string
          brand_color: string
          design_system: string
          id: string
          leaderboard_from: string
          leaderboard_to: string
          logo_url: string
          name: string
        }[]
      }
      get_public_team_outings: {
        Args: { p_team_id: string }
        Returns: {
          coach_notes: string | null
          created_at: string
          date: string
          event_type: string
          focus: string | null
          game_id: string | null
          id: string
          max_velocity: number | null
          notes: string | null
          pitch_count: number
          pitcher_id: string
          pitcher_name: string
          pitcher_uuid: string | null
          strikes: number | null
          team_id: string | null
          user_id: string | null
          video_1_pitch_type: number | null
          video_1_velocity: number | null
          video_2_pitch_type: number | null
          video_2_velocity: number | null
          video_url: string | null
          video_url_1: string | null
          video_url_2: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "outings"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_team_pitch_locations: {
        Args: { p_end: string; p_start: string; p_team_id: string }
        Returns: {
          created_at: string
          id: string
          is_strike: boolean
          outing_id: string
          pitch_number: number
          pitch_type: number
          pitcher_id: string
          team_id: string | null
          user_id: string | null
          x_location: number
          y_location: number
        }[]
        SetofOptions: {
          from: "*"
          to: "pitch_locations"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_team_pitchers: {
        Args: { p_team_id: string }
        Returns: {
          active: boolean
          baseball_iq_rating: string | null
          coachability_rating: string | null
          created_at: string
          effort_rating: string | null
          high_impact_arm: boolean
          id: string
          max_weekly_pitches: number
          name: string
          pitch_types: Json | null
          team_id: string | null
          updated_at: string
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "pitchers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_team_workout_assignments: {
        Args: { p_team_id: string }
        Returns: {
          attachment_url: string | null
          created_at: string
          description: string | null
          double_points: boolean
          expires_at: string | null
          frequency: number
          id: string
          is_catch_up: boolean
          pitcher_id: string
          requires_photo: boolean
          team_id: string | null
          title: string
          updated_at: string
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "workout_assignments"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_team_workout_completions: {
        Args: { p_team_id: string }
        Returns: {
          assignment_id: string
          created_at: string
          day_of_week: number
          id: string
          notes: string | null
          photo_url: string | null
          pitcher_id: string
          week_start: string
        }[]
        SetofOptions: {
          from: "*"
          to: "workout_completions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_user_outings: {
        Args: { p_user_id: string }
        Returns: {
          coach_notes: string | null
          created_at: string
          date: string
          event_type: string
          focus: string | null
          game_id: string | null
          id: string
          max_velocity: number | null
          notes: string | null
          pitch_count: number
          pitcher_id: string
          pitcher_name: string
          pitcher_uuid: string | null
          strikes: number | null
          team_id: string | null
          user_id: string | null
          video_1_pitch_type: number | null
          video_1_velocity: number | null
          video_2_pitch_type: number | null
          video_2_velocity: number | null
          video_url: string | null
          video_url_1: string | null
          video_url_2: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "outings"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_user_pitch_locations: {
        Args: { p_end: string; p_start: string; p_user_id: string }
        Returns: {
          created_at: string
          id: string
          is_strike: boolean
          outing_id: string
          pitch_number: number
          pitch_type: number
          pitcher_id: string
          team_id: string | null
          user_id: string | null
          x_location: number
          y_location: number
        }[]
        SetofOptions: {
          from: "*"
          to: "pitch_locations"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_user_pitchers: {
        Args: { p_user_id: string }
        Returns: {
          active: boolean
          baseball_iq_rating: string | null
          coachability_rating: string | null
          created_at: string
          effort_rating: string | null
          high_impact_arm: boolean
          id: string
          max_weekly_pitches: number
          name: string
          pitch_types: Json | null
          team_id: string | null
          updated_at: string
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "pitchers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_user_workout_assignments: {
        Args: { p_user_id: string }
        Returns: {
          attachment_url: string | null
          created_at: string
          description: string | null
          double_points: boolean
          expires_at: string | null
          frequency: number
          id: string
          is_catch_up: boolean
          pitcher_id: string
          requires_photo: boolean
          team_id: string | null
          title: string
          updated_at: string
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "workout_assignments"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_user_workout_completions: {
        Args: { p_user_id: string }
        Returns: {
          assignment_id: string
          created_at: string
          day_of_week: number
          id: string
          notes: string | null
          photo_url: string | null
          pitcher_id: string
          week_start: string
        }[]
        SetofOptions: {
          from: "*"
          to: "workout_completions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_published_report_card: {
        Args: { p_pitcher_id: string }
        Returns: {
          id: string
          narrative_areas: string
          narrative_strengths: string
          narrative_summary: string
          period_end: string
          period_start: string
          position_primary: string
          position_support_1: string
          position_support_2: string
          tryout_focus: string
        }[]
      }
      is_team_admin: {
        Args: { _team_id: string; _user_id: string }
        Returns: boolean
      }
      is_team_member: {
        Args: { _team_id: string; _user_id: string }
        Returns: boolean
      }
      is_team_owner: {
        Args: { _team_id: string; _user_id: string }
        Returns: boolean
      }
      is_valid_workout_upload_path: {
        Args: { _name: string }
        Returns: boolean
      }
      join_team_by_code: { Args: { p_code: string }; Returns: string }
      mark_workout_complete: {
        Args: {
          p_assignment_id: string
          p_day_of_week: number
          p_notes: string
          p_pitcher_id: string
          p_week_start: string
        }
        Returns: {
          assignment_id: string
          created_at: string
          day_of_week: number
          id: string
          notes: string | null
          photo_url: string | null
          pitcher_id: string
          week_start: string
        }[]
        SetofOptions: {
          from: "*"
          to: "workout_completions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      remove_team_member: {
        Args: { p_member_row_id: string }
        Returns: undefined
      }
      set_team_member_role: {
        Args: { p_member_row_id: string; p_new_role: string }
        Returns: undefined
      }
      unmark_workout_complete: {
        Args: { p_completion_id: string; p_pitcher_id: string }
        Returns: undefined
      }
      update_workout_completion_notes: {
        Args: { p_completion_id: string; p_notes: string; p_pitcher_id: string }
        Returns: undefined
      }
      update_workout_completion_photo: {
        Args: {
          p_completion_id: string
          p_photo_url: string
          p_pitcher_id: string
        }
        Returns: undefined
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
