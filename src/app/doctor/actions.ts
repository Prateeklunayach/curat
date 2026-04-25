'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function resolveAccessRequest(accessId: string, status: 'approved' | 'rejected') {
  const supabase = await createClient()

  const { error } = await supabase
    .from('doctor_prescription_access')
    .update({ status })
    .eq('id', accessId)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath('/doctor')
  return { success: true }
}

export async function logRecordAccess(patientId: string, resourceId: string, resourceType: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  await supabase.from('audit_logs').insert({
    actor_id: user.id,
    patient_id: patientId,
    action: 'VIEW_RECORD',
    resource_type: resourceType,
    resource_id: resourceId
  })
}
