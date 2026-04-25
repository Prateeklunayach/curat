'use client'

import { useState, useEffect } from 'react'
import PostConsultationReview from './PostConsultationReview'
import { createClient } from '@/utils/supabase/client'

export default function ReviewTrigger() {
  const [pendingReview, setPendingReview] = useState<any>(null)
  const supabase = createClient()

  useEffect(() => {
    checkPendingReviews()
  }, [])

  async function checkPendingReviews() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    // 1. Get last 5 done appointments
    const { data: appointments } = await supabase
      .from('appointments')
      .select('id, doctor_id, doctor_profiles(full_name)')
      .eq('patient_id', user.id)
      .eq('status', 'done')
      .order('appointment_date', { ascending: false })
      .limit(5)

    if (!appointments?.length) return

    // 2. Check which ones have reviews
    const { data: reviews } = await supabase
      .from('reviews')
      .select('appointment_id')
      .in('appointment_id', appointments.map(a => a.id))

    const reviewedIds = new Set(reviews?.map(r => r.appointment_id))
    const unreviewed = appointments.find(a => !reviewedIds.has(a.id))

    if (unreviewed) {
      setPendingReview(unreviewed)
    }
  }

  if (!pendingReview) return null

  return (
    <PostConsultationReview
      doctorId={pendingReview.doctor_id}
      appointmentId={pendingReview.id}
      doctorName={pendingReview.doctor_profiles?.full_name || 'your doctor'}
      onClose={() => setPendingReview(null)}
    />
  )
}
