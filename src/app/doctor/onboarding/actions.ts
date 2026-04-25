'use server'

import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

export async function submitDoctorOnboarding(formData: FormData) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Parse fields
  const full_name = formData.get('full_name') as string
  const dob = formData.get('dob') as string
  const gender = formData.get('gender') as string
  const phone = formData.get('phone') as string
  const specialization = formData.get('specialization') as string
  const qualifications = formData.get('qualifications') as string
  const experience_years = parseInt(formData.get('experience_years') as string) || 0
  const registration_number = formData.get('registration_number') as string
  const council_name = formData.get('council_name') as string
  const registration_year = parseInt(formData.get('registration_year') as string) || 0
  const clinic_name = formData.get('clinic_name') as string
  const clinic_address = formData.get('clinic_address') as string

  // Upsert the doctor_profiles table
  const { error } = await supabase.from('doctor_profiles').upsert(
    {
      user_id: user.id,
      full_name,
      dob: dob || null,
      gender,
      phone,
      specialization,
      qualifications,
      experience_years,
      registration_number,
      council_name,
      registration_year,
      clinic_name,
      clinic_address,
      verification_status: 'pending' // automatically drops them into pending state
    },
    { onConflict: 'user_id' }
  )

  if (error) {
    console.error('Failed to save doctor profile:', error.message)
    redirect('/doctor/onboarding?error=' + encodeURIComponent(error.message))
  }

  // Next up, redirect to dashboard which will lock them until verified
  revalidatePath('/doctor')
  redirect('/doctor')
}
