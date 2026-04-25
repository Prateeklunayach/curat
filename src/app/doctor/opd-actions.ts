'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

/**
 * Starts a new clinical session for the doctor.
 */
export async function startOpdSession(clinicName: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('opd_sessions')
    .insert({
      doctor_id: user.id,
      clinic_name: clinicName,
      status: 'active',
      started_at: new Date().toISOString()
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  
  revalidatePath('/doctor')
  return data
}

/**
 * Ends an active OPD session.
 */
export async function endOpdSession(sessionId: string) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('opd_sessions')
    .update({
      status: 'ended',
      ended_at: new Date().toISOString()
    })
    .eq('id', sessionId)

  if (error) throw new Error(error.message)

  revalidatePath('/doctor')
  return { success: true }
}

/**
 * Calls the next patient in the queue.
 * Marks the current patient as completed/finished if applicable.
 */
export async function callNextPatient(sessionId: string, currentQueueId?: string) {
  const supabase = await createClient()

  // 1. Mark current as consulting -> completed (if we want to automate, but usually doctors click "Complete")
  // For now, let's just find the next 'waiting' patient with the lowest position.
  
  const { data: nextPatient, error: findError } = await supabase
    .from('opd_queue')
    .select('*')
    .eq('session_id', sessionId)
    .eq('status', 'waiting')
    .order('position', { ascending: true })
    .limit(1)
    .single()

  if (findError || !nextPatient) return null

  const { error: updateError } = await supabase
    .from('opd_queue')
    .update({ status: 'calling' })
    .eq('id', nextPatient.id)

  if (updateError) throw new Error(updateError.message)

  revalidatePath('/doctor')
  return nextPatient
}

/**
 * Updates the live consultation draft data.
 */
export async function updateLiveConsultation(sessionId: string, patientId: string, consultationData: any) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('opd_live_consultations')
    .upsert({
      session_id: sessionId,
      patient_id: patientId,
      data: consultationData,
      updated_at: new Date().toISOString()
    })

  if (error) throw new Error(error.message)
  return { success: true }
}

/**
 * Finalizes the consultation, moves data to permanent prescriptions table, 
 * and marks the queue entry as completed.
 */
export async function completeConsultation(sessionId: string, patientId: string, consultationData: any) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // 1. Save to permanent prescriptions
  const { error: pError } = await supabase
    .from('prescriptions')
    .insert({
      user_id: patientId,
      doctor_id: user?.id,
      clinic_name: consultationData.clinic_name,
      diagnosis: consultationData.diagnosis,
      medicines: consultationData.medicines,
      prescription_date: new Date().toISOString().split('T')[0]
    })

  if (pError) throw new Error(pError.message)

  // 2. Mark queue as completed
  await supabase
    .from('opd_queue')
    .update({ status: 'completed' })
    .eq('session_id', sessionId)
    .eq('patient_id', patientId)

  // 3. Clear live draft
  await supabase
    .from('opd_live_consultations')
    .delete()
    .eq('session_id', sessionId)
    .eq('patient_id', patientId)

  // 4. Send notification to patient
  await supabase.from('notifications').insert({
    user_id: patientId,
    title: 'New Prescription',
    message: `A new prescription from your visit at ${consultationData.clinic_name} is now available.`,
    type: 'prescription'
  })

  revalidatePath('/doctor')
  return { success: true }
}
