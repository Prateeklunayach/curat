'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function submitVitals(formData: FormData) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const vitals = {
    patient_id: user.id,
    blood_pressure_systolic: parseInt(formData.get('blood_pressure_systolic') as string) || null,
    blood_pressure_diastolic: parseInt(formData.get('blood_pressure_diastolic') as string) || null,
    heart_rate: parseInt(formData.get('heart_rate') as string) || null,
    blood_glucose: parseFloat(formData.get('blood_glucose') as string) || null,
    spo2: parseInt(formData.get('spo2') as string) || null,
    temperature_c: parseFloat(formData.get('temperature_c') as string) || null,
    weight_kg: parseFloat(formData.get('weight_kg') as string) || null,
    notes: formData.get('notes') as string || null,
  }

  const { error } = await supabase.from('health_vitals').insert(vitals)

  if (error) {
    throw new Error(error.message)
  }

  // Invalidate any existing health summary cache since data has changed
  await supabase.from('health_summaries').delete().eq('patient_id', user.id)

  revalidatePath('/patient/health')
  redirect('/patient/health')
}
