'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

/**
 * Checks a patient into a doctor's active OPD session.
 */
export async function joinOpdQueue(doctorId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  // 1. Find the active session for this doctor
  const { data: session, error: sError } = await supabase
    .from('opd_sessions')
    .select('id')
    .eq('doctor_id', doctorId)
    .eq('status', 'active')
    .single()

  if (sError || !session) {
    throw new Error('Doctor does not have an active session currently.')
  }

  // 2. Get the current last position in the queue
  const { data: lastEntry } = await supabase
    .from('opd_queue')
    .select('position')
    .eq('session_id', session.id)
    .order('position', { ascending: false })
    .limit(1)
    .single()

  const nextPosition = (lastEntry?.position || 0) + 1

  // 3. Join the queue
  const { error } = await supabase
    .from('opd_queue')
    .insert({
      session_id: session.id,
      patient_id: user.id,
      position: nextPosition,
      status: 'waiting'
    })

  if (error) {
    if (error.code === '23505') throw new Error('You are already in this queue.')
    throw new Error(error.message)
  }

  revalidatePath('/patient')
  return { success: true }
}
