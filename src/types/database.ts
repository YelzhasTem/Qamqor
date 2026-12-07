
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
            "achievements": {
                  Row: {
                    "created_at": string,"description": string,"icon": string,"id": string,"required_hours": number,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description": string,"icon"?: string,"id"?: string,"required_hours": number,"title": string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"icon"?: string,"id"?: string,"required_hours"?: number,"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"certificates": {
                  Row: {
                    "certificate_url": string,"id": string,"issued_at": string,"project_id": string,"volunteer_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "certificate_url": string,"id"?: string,"issued_at"?: string,"project_id": string,"volunteer_id": string
                  }
                  Update: {
                    "certificate_url"?: string,"id"?: string,"issued_at"?: string,"project_id"?: string,"volunteer_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "certificates_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_public_stats"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "certificates_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "public_volunteer_projects"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "certificates_volunteer_id_fkey"
      columns: ["volunteer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_volunteer_id_fkey"
      columns: ["volunteer_id"]
isOneToOne: false
      referencedRelation: "public_volunteer_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"hours_corrections": {
                  Row: {
                    "corrected_at": string,"corrected_by": string | null,"id": string,"new_hours": number,"old_hours": number,"project_id": string,"reason": string,"volunteer_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "corrected_at"?: string,"corrected_by"?: string | null,"id"?: string,"new_hours": number,"old_hours": number,"project_id": string,"reason": string,"volunteer_id": string
                  }
                  Update: {
                    "corrected_at"?: string,"corrected_by"?: string | null,"id"?: string,"new_hours"?: number,"old_hours"?: number,"project_id"?: string,"reason"?: string,"volunteer_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "hours_corrections_corrected_by_fkey"
      columns: ["corrected_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hours_corrections_corrected_by_fkey"
      columns: ["corrected_by"]
isOneToOne: false
      referencedRelation: "public_volunteer_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hours_corrections_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_public_stats"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "hours_corrections_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hours_corrections_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "public_volunteer_projects"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "hours_corrections_volunteer_id_fkey"
      columns: ["volunteer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hours_corrections_volunteer_id_fkey"
      columns: ["volunteer_id"]
isOneToOne: false
      referencedRelation: "public_volunteer_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"organization_members": {
                  Row: {
                    "joined_at": string,"organization_id": string,"role": Database["public"]['Enums']["org_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "joined_at"?: string,"organization_id": string,"role"?: Database["public"]['Enums']["org_role"],"user_id": string
                  }
                  Update: {
                    "joined_at"?: string,"organization_id"?: string,"role"?: Database["public"]['Enums']["org_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "organization_members_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "organization_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "organization_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_volunteer_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"organizations": {
                  Row: {
                    "category": string | null,"city": string,"created_at": string,"id": string,"is_demo": boolean,"logo_url": string | null,"name": string,"slug": string,"status": string,"summary": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string | null,"city"?: string,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"logo_url"?: string | null,"name": string,"slug": string,"status"?: string,"summary"?: string,"updated_at"?: string
                  }
                  Update: {
                    "category"?: string | null,"city"?: string,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"logo_url"?: string | null,"name"?: string,"slug"?: string,"status"?: string,"summary"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"bio": string | null,"consent_at": string | null,"consent_version": string | null,"created_at": string,"full_name": string,"id": string,"onboarded_at": string | null,"phone": string | null,"public_profile": boolean,"role": Database["public"]['Enums']["user_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"bio"?: string | null,"consent_at"?: string | null,"consent_version"?: string | null,"created_at"?: string,"full_name"?: string,"id": string,"onboarded_at"?: string | null,"phone"?: string | null,"public_profile"?: boolean,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"bio"?: string | null,"consent_at"?: string | null,"consent_version"?: string | null,"created_at"?: string,"full_name"?: string,"id"?: string,"onboarded_at"?: string | null,"phone"?: string | null,"public_profile"?: boolean,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"project_applications": {
                  Row: {
                    "applied_at": string,"checked_in_at": string | null,"checked_in_by": string | null,"checkin_code": string | null,"id": string,"project_id": string,"status": Database["public"]['Enums']["application_status"],"updated_at": string,"volunteer_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "applied_at"?: string,"checked_in_at"?: string | null,"checked_in_by"?: string | null,"checkin_code"?: string | null,"id"?: string,"project_id": string,"status"?: Database["public"]['Enums']["application_status"],"updated_at"?: string,"volunteer_id": string
                  }
                  Update: {
                    "applied_at"?: string,"checked_in_at"?: string | null,"checked_in_by"?: string | null,"checkin_code"?: string | null,"id"?: string,"project_id"?: string,"status"?: Database["public"]['Enums']["application_status"],"updated_at"?: string,"volunteer_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_applications_checked_in_by_fkey"
      columns: ["checked_in_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_applications_checked_in_by_fkey"
      columns: ["checked_in_by"]
isOneToOne: false
      referencedRelation: "public_volunteer_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_applications_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_public_stats"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "project_applications_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_applications_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "public_volunteer_projects"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "project_applications_volunteer_id_fkey"
      columns: ["volunteer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_applications_volunteer_id_fkey"
      columns: ["volunteer_id"]
isOneToOne: false
      referencedRelation: "public_volunteer_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"project_coordinators": {
                  Row: {
                    "assigned_at": string,"assigned_by": string | null,"project_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_at"?: string,"assigned_by"?: string | null,"project_id": string,"user_id": string
                  }
                  Update: {
                    "assigned_at"?: string,"assigned_by"?: string | null,"project_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_coordinators_assigned_by_fkey"
      columns: ["assigned_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_coordinators_assigned_by_fkey"
      columns: ["assigned_by"]
isOneToOne: false
      referencedRelation: "public_volunteer_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_coordinators_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_public_stats"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "project_coordinators_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_coordinators_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "public_volunteer_projects"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "project_coordinators_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_coordinators_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_volunteer_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"project_whatsapp_groups": {
                  Row: {
                    "created_at": string,"project_id": string,"updated_at": string,"whatsapp_group_url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"project_id": string,"updated_at"?: string,"whatsapp_group_url": string
                  }
                  Update: {
                    "created_at"?: string,"project_id"?: string,"updated_at"?: string,"whatsapp_group_url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_whatsapp_groups_project_id_fkey"
      columns: ["project_id"]
isOneToOne: true
      referencedRelation: "project_public_stats"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "project_whatsapp_groups_project_id_fkey"
      columns: ["project_id"]
isOneToOne: true
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_whatsapp_groups_project_id_fkey"
      columns: ["project_id"]
isOneToOne: true
      referencedRelation: "public_volunteer_projects"
      referencedColumns: ["project_id"]
    }
                  ]
                },"projects": {
                  Row: {
                    "address": string | null,"benefits": (string)[],"category": string,"city": string,"coordinator_id": string | null,"cover_url": string | null,"created_at": string,"description": string,"end_date": string,"format": Database["public"]['Enums']["project_format"],"id": string,"organization_id": string | null,"required_volunteers": number,"requirements": string | null,"start_date": string,"status": Database["public"]['Enums']["project_status"],"title": string,"updated_at": string,"volunteer_hours": number,"assert_checkin_open": undefined | null,"assert_mark_open": undefined | null
                  }
                  ComputedFields: "assert_checkin_open" | "assert_mark_open"
                  Insert: {
                    "address"?: string | null,"benefits"?: (string)[],"category": string,"city": string,"coordinator_id"?: string | null,"cover_url"?: string | null,"created_at"?: string,"description": string,"end_date": string,"format"?: Database["public"]['Enums']["project_format"],"id"?: string,"organization_id"?: string | null,"required_volunteers"?: number,"requirements"?: string | null,"start_date": string,"status"?: Database["public"]['Enums']["project_status"],"title": string,"updated_at"?: string,"volunteer_hours"?: number
                  }
                  Update: {
                    "address"?: string | null,"benefits"?: (string)[],"category"?: string,"city"?: string,"coordinator_id"?: string | null,"cover_url"?: string | null,"created_at"?: string,"description"?: string,"end_date"?: string,"format"?: Database["public"]['Enums']["project_format"],"id"?: string,"organization_id"?: string | null,"required_volunteers"?: number,"requirements"?: string | null,"start_date"?: string,"status"?: Database["public"]['Enums']["project_status"],"title"?: string,"updated_at"?: string,"volunteer_hours"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "projects_coordinator_id_fkey"
      columns: ["coordinator_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "projects_coordinator_id_fkey"
      columns: ["coordinator_id"]
isOneToOne: false
      referencedRelation: "public_volunteer_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "projects_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"volunteer_achievements": {
                  Row: {
                    "achievement_id": string,"awarded_at": string,"id": string,"volunteer_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "achievement_id": string,"awarded_at"?: string,"id"?: string,"volunteer_id": string
                  }
                  Update: {
                    "achievement_id"?: string,"awarded_at"?: string,"id"?: string,"volunteer_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "volunteer_achievements_achievement_id_fkey"
      columns: ["achievement_id"]
isOneToOne: false
      referencedRelation: "achievements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "volunteer_achievements_volunteer_id_fkey"
      columns: ["volunteer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "volunteer_achievements_volunteer_id_fkey"
      columns: ["volunteer_id"]
isOneToOne: false
      referencedRelation: "public_volunteer_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"volunteer_hours": {
                  Row: {
                    "confirmed_at": string | null,"confirmed_by": string | null,"created_at": string,"hours": number,"id": string,"project_id": string,"status": Database["public"]['Enums']["hour_status"],"updated_at": string,"volunteer_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "confirmed_at"?: string | null,"confirmed_by"?: string | null,"created_at"?: string,"hours": number,"id"?: string,"project_id": string,"status"?: Database["public"]['Enums']["hour_status"],"updated_at"?: string,"volunteer_id": string
                  }
                  Update: {
                    "confirmed_at"?: string | null,"confirmed_by"?: string | null,"created_at"?: string,"hours"?: number,"id"?: string,"project_id"?: string,"status"?: Database["public"]['Enums']["hour_status"],"updated_at"?: string,"volunteer_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "volunteer_hours_confirmed_by_fkey"
      columns: ["confirmed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "volunteer_hours_confirmed_by_fkey"
      columns: ["confirmed_by"]
isOneToOne: false
      referencedRelation: "public_volunteer_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "volunteer_hours_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_public_stats"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "volunteer_hours_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "volunteer_hours_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "public_volunteer_projects"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "volunteer_hours_volunteer_id_fkey"
      columns: ["volunteer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "volunteer_hours_volunteer_id_fkey"
      columns: ["volunteer_id"]
isOneToOne: false
      referencedRelation: "public_volunteer_profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "platform_stats": {
                  Row: {
                    "confirmed_hours": number | null,"projects": number | null,"volunteers": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"project_public_stats": {
                  Row: {
                    "available_places": number | null,"participant_count": number | null,"project_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"public_volunteer_profiles": {
                  Row: {
                    "avatar_url": string | null,"bio": string | null,"completed_projects": number | null,"confirmed_hours": number | null,"created_at": string,"full_name": string,"id": string,"public_profile": boolean
                  }
                  ComputedFields: never
                  Insert: {
                           "avatar_url"?: string | null,"bio"?: string | null,"completed_projects"?: never,"confirmed_hours"?: never,"created_at"?: string | null,"full_name"?: string | null,"id"?: string | null,"public_profile"?: boolean | null
                         }
                        Update: {
                           "avatar_url"?: string | null,"bio"?: string | null,"completed_projects"?: never,"confirmed_hours"?: never,"created_at"?: string | null,"full_name"?: string | null,"id"?: string | null,"public_profile"?: boolean | null
                         }
                        Relationships: [
                    
                  ]
                },"public_volunteer_projects": {
                  Row: {
                    "category": string,"city": string,"cover_url": string | null,"end_date": string,"hours": number | null,"project_id": string,"start_date": string,"title": string,"volunteer_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "project_applications_volunteer_id_fkey"
      columns: ["volunteer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_applications_volunteer_id_fkey"
      columns: ["volunteer_id"]
isOneToOne: false
      referencedRelation: "public_volunteer_profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "accept_consent":
{ Args: { "version": string }; Returns: string
                           },
"admin_delete_volunteer_user":
{ Args: { "target_user_id": string }; Returns: undefined
                           },
"admin_list_users":
{ Args: Record<PropertyKey, never>; Returns: {
              "avatar_url": string,"coordinated_projects": number,"created_at": string,"email": string,"full_name": string,"id": string,"org_role": Database["public"]['Enums']["org_role"],"organization_id": string,"organization_name": string,"role": Database["public"]['Enums']["user_role"]
            }[]
                           },
"admin_organization_team":
{ Args: { "target_org": string }; Returns: {
              "email": string,"full_name": string,"joined_at": string,"role": Database["public"]['Enums']["org_role"],"user_id": string
            }[]
                           },
"admin_organizations":
{ Args: Record<PropertyKey, never>; Returns: {
              "category": string,"city": string,"confirmed_hours": number,"created_at": string,"id": string,"logo_url": string,"name": string,"projects": number,"slug": string,"status": string,"summary": string,"team_size": number,"volunteers": number
            }[]
                           },
"apply_to_project":
{ Args: { "target": string }; Returns: {
              "applied_at": string,
"checked_in_at": string | null,
"checked_in_by": string | null,
"checkin_code": string | null,
"id": string,
"project_id": string,
"status": Database["public"]['Enums']["application_status"],
"updated_at": string,
"volunteer_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "project_applications"
        isOneToOne: true
        isSetofReturn: false
      } },
"assert_checkin_open":
{ Args: { "project_row": Omit<Database["public"]['Tables']["projects"]['Row'], Database["public"]['Tables']["projects"]['ComputedFields']> }; Returns: undefined
                           },
"assert_mark_open":
{ Args: { "project_row": Omit<Database["public"]['Tables']["projects"]['Row'], Database["public"]['Tables']["projects"]['ComputedFields']> }; Returns: undefined
                           },
"assign_project_coordinator":
{ Args: { "target_project": string,"target_user": string }; Returns: undefined
                           },
"check_in":
{ Args: { "code": string }; Returns: Database["public"]['CompositeTypes']["checkin_result"]
                          SetofOptions: {
        from: "*"
        to: "checkin_result"
        isOneToOne: true
        isSetofReturn: false
      } },
"checkin_preview":
{ Args: { "code": string }; Returns: Database["public"]['CompositeTypes']["checkin_result"]
                          SetofOptions: {
        from: "*"
        to: "checkin_result"
        isOneToOne: true
        isSetofReturn: false
      } },
"checkin_result_for":
{ Args: { "application_id": string,"outcome": string }; Returns: Database["public"]['CompositeTypes']["checkin_result"]
                          SetofOptions: {
        from: "*"
        to: "checkin_result"
        isOneToOne: true
        isSetofReturn: false
      } },
"complete_onboarding":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"correct_hours":
{ Args: { "application_id": string,"new_hours": number,"reason": string }; Returns: number
                           },
"delete_my_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"find_checkin_application":
{ Args: { "caller": string,"code": string }; Returns: {
              "applied_at": string,
"checked_in_at": string | null,
"checked_in_by": string | null,
"checkin_code": string | null,
"id": string,
"project_id": string,
"status": Database["public"]['Enums']["application_status"],
"updated_at": string,
"volunteer_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "project_applications"
        isOneToOne: true
        isSetofReturn: false
      } },
"has_current_project_application":
{ Args: { "target_project_id": string }; Returns: boolean
                           },
"has_public_profile":
{ Args: { "target_user": string }; Returns: boolean
                           },
"is_admin":
{ Args: { "user_id"?: string }; Returns: boolean
                           },
"is_org_head":
{ Args: { "target_org": string,"target_user"?: string }; Returns: boolean
                           },
"is_org_staff":
{ Args: { "target_org": string,"target_user"?: string }; Returns: boolean
                           },
"is_project_coordinator":
{ Args: { "target_project": string }; Returns: boolean
                           },
"is_staff_anywhere":
{ Args: { "target_user"?: string }; Returns: boolean
                           },
"is_volunteer_account":
{ Args: { "target_user"?: string }; Returns: boolean
                           },
"join_organization":
{ Args: { "target": string }; Returns: {
              "joined_at": string,
"organization_id": string,
"role": Database["public"]['Enums']["org_role"],
"user_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "organization_members"
        isOneToOne: true
        isSetofReturn: false
      } },
"leave_organization":
{ Args: { "target": string }; Returns: number
                           },
"managed_project_stats":
{ Args: Record<PropertyKey, never>; Returns: {
              "access": string,"approved": number,"attended": number,"completed": number,"pending": number,"pending_hours": number,"project_id": string,"rejected": number
            }[]
                           },
"manages_project":
{ Args: { "target_project": string,"target_user"?: string }; Returns: boolean
                           },
"new_checkin_code":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"organization_people":
{ Args: { "person_ids": (string)[],"target_org": string }; Returns: {
              "avatar_url": string,"confirmed_hours": number,"full_name": string,"id": string
            }[]
                           },
"organization_phones":
{ Args: { "person_ids": (string)[],"target_org": string }; Returns: {
              "id": string,"phone": string
            }[]
                           },
"organization_project_stats":
{ Args: { "target_org": string }; Returns: {
              "approved": number,"attended": number,"completed": number,"pending": number,"pending_hours": number,"project_id": string,"rejected": number
            }[]
                           },
"organization_summary":
{ Args: { "target_org": string }; Returns: {
              "confirmed_hours": number,"events_held": number,"volunteers": number
            }[]
                           },
"organization_volunteers":
{ Args: { "page_offset"?: number,"page_size"?: number,"search"?: string,"target_org": string }; Returns: {
              "avatar_url": string,"confirmed_hours": number,"events_attended": number,"full_name": string,"id": string,"joined_at": string,"total_count": number
            }[]
                           },
"owns_project":
{ Args: { "target_project_id": string,"user_id"?: string }; Returns: boolean
                           },
"project_access":
{ Args: { "target_project": string }; Returns: string
                           },
"project_access_for":
{ Args: { "target_project": string,"target_user": string }; Returns: string
                           },
"project_coordinators_of":
{ Args: { "project_ids": (string)[] }; Returns: {
              "assigned_at": string,"avatar_url": string,"full_name": string,"project_id": string,"user_id": string
            }[]
                           },
"project_has_applications":
{ Args: { "target_project": string }; Returns: boolean
                           },
"project_has_capacity":
{ Args: { "target_project_id": string }; Returns: boolean
                           },
"project_not_ended":
{ Args: { "target_project": string }; Returns: boolean
                           },
"project_people":
{ Args: { "target_project": string }; Returns: {
              "avatar_url": string,"confirmed_hours": number,"full_name": string,"id": string
            }[]
                           },
"project_phones":
{ Args: { "target_project": string }; Returns: {
              "id": string,"phone": string
            }[]
                           },
"remove_org_staff":
{ Args: { "target_org": string,"target_user": string }; Returns: undefined
                           },
"set_application_status":
{ Args: { "application_ids": (string)[],"new_status": Database["public"]['Enums']["application_status"] }; Returns: number
                           },
"set_hours":
{ Args: { "application_ids": (string)[],"decision": string,"hours_values"?: (number)[] }; Returns: number
                           },
"set_org_staff":
{ Args: { "new_role": Database["public"]['Enums']["org_role"],"target_org": string,"user_email": string }; Returns: string
                           },
"unassign_project_coordinator":
{ Args: { "target_project": string,"target_user": string }; Returns: undefined
                           },
"volunteer_feed":
{ Args: { "page_offset"?: number,"page_size"?: number,"scope"?: string }; Returns: {
              "address": string,"application_id": string,"application_status": Database["public"]['Enums']["application_status"],"available_places": number,"capacity": number,"category": string,"city": string,"cover_url": string,"end_date": string,"format": Database["public"]['Enums']["project_format"],"organization_id": string,"organization_logo_url": string,"organization_name": string,"project_id": string,"start_date": string,"title": string
            }[]
                           }
          }
          Enums: {
            "application_status": "pending"|"approved"|"rejected"|"attended"|"completed","hour_status": "pending"|"confirmed"|"rejected","org_role": "volunteer"|"coordinator"|"head","project_format": "online"|"offline","project_status": "draft"|"published"|"completed"|"cancelled","user_role": "volunteer"|"coordinator"|"admin"
          }
          CompositeTypes: {
            "checkin_result": {
                        "outcome": string | null,"application_id": string | null,"application_status": Database["public"]['Enums']["application_status"] | null,"volunteer_id": string | null,"volunteer_name": string | null,"volunteer_avatar_url": string | null,"project_id": string | null,"project_title": string | null,"project_status": Database["public"]['Enums']["project_status"] | null,"start_date": string | null,"end_date": string | null,"address": string | null,"checked_in_at": string | null
                      }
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
            "application_status": ["pending", "approved", "rejected", "attended", "completed"],"hour_status": ["pending", "confirmed", "rejected"],"org_role": ["volunteer", "coordinator", "head"],"project_format": ["online", "offline"],"project_status": ["draft", "published", "completed", "cancelled"],"user_role": ["volunteer", "coordinator", "admin"]
          }
        }
} as const
