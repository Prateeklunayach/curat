'use client'

import { useState } from 'react'
import { Star, MessageSquare, Send, X, CheckCircle2 } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { cn } from '@/lib/utils'

export default function PostConsultationReview({ 
  doctorId, 
  appointmentId, 
  doctorName,
  onClose 
}: { 
  doctorId: string; 
  appointmentId: string; 
  doctorName: string;
  onClose: () => void 
}) {
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const supabase = createClient()

  async function handleSubmit() {
    if (rating === 0) return
    setIsSubmitting(true)
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { error } = await supabase
      .from('reviews')
      .insert([{
        doctor_id: doctorId,
        patient_id: user.id,
        appointment_id: appointmentId,
        rating,
        comment
      }])
    
    setIsSubmitting(false)
    if (!error) {
      setIsSubmitted(true)
      setTimeout(onClose, 2000)
    }
  }

  return (
    <div className="fixed inset-0 bg-text-primary/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-md rounded-[32px] overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
        <div className="p-8">
          {!isSubmitted ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 bg-primary-light/30 rounded-2xl flex items-center justify-center">
                  <Star className="w-6 h-6 text-primary fill-primary" />
                </div>
                <button onClick={onClose} className="p-2 hover:bg-surface rounded-full transition-colors">
                  <X className="w-5 h-5 text-text-muted" />
                </button>
              </div>

              <div>
                <h2 className="text-2xl font-extrabold tracking-tight">How was your session?</h2>
                <p className="text-text-secondary text-sm mt-1">Rate your consultation with <span className="font-bold text-primary">Dr. {doctorName}</span></p>
              </div>

              <div className="flex justify-center gap-2 py-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className="p-1 transition-transform active:scale-90"
                    onMouseEnter={() => setHover(star)}
                    onMouseLeave={() => setHover(0)}
                    onClick={() => setRating(star)}
                  >
                    <Star
                      className={cn(
                        "w-10 h-10 transition-all",
                        (hover || rating) >= star 
                          ? "fill-primary text-primary" 
                          : "text-border fill-transparent"
                      )}
                    />
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-text-muted tracking-widest pl-1">Your Feedback (Optional)</label>
                <div className="relative">
                  <MessageSquare className="absolute left-4 top-4 w-4 h-4 text-text-muted" />
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Tell us about the consultation..."
                    className="w-full bg-surface border-none rounded-2xl pl-12 pr-4 py-4 text-sm min-h-[120px] focus:ring-2 focus:ring-primary/20 outline-none resize-none"
                  />
                </div>
              </div>

              <button
                onClick={handleSubmit}
                disabled={rating === 0 || isSubmitting}
                className={cn(
                  "w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all",
                  rating > 0 
                    ? "bg-primary text-white shadow-xl shadow-primary/20 hover:scale-[1.01]" 
                    : "bg-surface text-text-muted cursor-not-allowed"
                )}
              >
                {isSubmitting ? 'Submitting...' : (
                  <>
                    <Send className="w-4 h-4" /> Submit Review
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="py-12 text-center space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="w-20 h-20 bg-teal-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-10 h-10 text-teal-500" />
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight">Thank You!</h2>
              <p className="text-text-secondary text-sm max-w-[240px] mx-auto">Your feedback helps Dr. {doctorName} provide better care.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
