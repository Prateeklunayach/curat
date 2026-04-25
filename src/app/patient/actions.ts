'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function requestPrescriptionAccess(prescriptionId: string, doctorId: string) {
  const supabase = await createClient()

  // First verify the logged in user owns this prescription roughly or rely on RLS
  // Insert into doctor_prescription_access
  const { error } = await supabase.from('doctor_prescription_access').insert({
    doctor_id: doctorId,
    prescription_id: prescriptionId,
    status: 'pending'
  })

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath('/patient/records')
  return { success: true }
}
