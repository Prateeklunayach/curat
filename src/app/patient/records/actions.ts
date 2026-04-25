'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

/**
 * Grants a doctor temporary access to view a specific prescription record.
 */
export async function grantDoctorAccess(prescriptionId: string, doctorId: string) {
  const supabase = await createClient()

  // Insert or Upsert the access record
  const { error } = await supabase
    .from('doctor_prescription_access')
    .upsert({
      prescription_id: prescriptionId,
      doctor_id: doctorId,
      status: 'pending', // Usually defaults to pending for doctor to accept
      requested_at: new Date().toISOString()
    }, { onConflict: 'prescription_id, doctor_id' })

  if (error) {
    console.error('Error granting access:', error.message)
    throw new Error('Could not grant access. Please try again.')
  }

  // Notify the doctor
  await supabase.from('notifications').insert({
    user_id: doctorId,
    title: 'New Access Request',
    message: `A patient has shared a medical record with you for review.`,
    type: 'access_request',
    action_url: '/doctor?tab=overview'
  })

  revalidatePath('/patient/records')
  return { success: true }
}
