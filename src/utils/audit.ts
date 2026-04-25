import { createClient } from '@/utils/supabase/server'

export type AuditAction = 'VIEW_PRESCRIPTION' | 'VIEW_LAB_REPORT' | 'DOWNLOAD_RECORD' | 'SHARE_ACCESS'

export async function logAudit(params: {
  patientId: string
  action: AuditAction
  resourceType: string
  resourceId?: string
  metadata?: any
}) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return

    const { error } = await supabase
      .from('audit_logs')
      .insert([{
        actor_id: user.id,
        patient_id: params.patientId,
        action: params.action,
        resource_type: params.resourceType,
        resource_id: params.resourceId,
        metadata: {
          ...params.metadata,
          timestamp: new Date().toISOString()
        }
      }])

    if (error) console.error('Audit Log Error:', error)
  } catch (err) {
    console.error('Audit Utility Error:', err)
  }
}
