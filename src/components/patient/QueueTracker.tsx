'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import { joinOpdQueue } from '@/app/patient/opd-actions'
import { Users, Clock, Loader2, Sparkles, CheckCircle2, ChevronRight, Stethoscope } from 'lucide-react'
import LiveConsultationView from './LiveConsultationView'


export default function QueueTracker({ doctorId }: { doctorId: string }) {
  const [session, setSession] = useState<any>(null)
  const [queueEntry, setQueueEntry] = useState<any>(null)
  const [waitingCount, setWaitingCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [showLive, setShowLive] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    fetchStatus()
    
    // Subscribe to status changes
    const channel = supabase
      .channel('patient_queue_updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'opd_queue' }, () => {
        fetchStatus()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [doctorId])

  const fetchStatus = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    // 1. Get active session
    const { data: activeSession } = await supabase
      .from('opd_sessions')
      .select('*, doctor:doctor_profiles(full_name, specialization)')
      .eq('doctor_id', doctorId)
      .eq('status', 'active')
      .single()
    
    setSession(activeSession)

    if (activeSession) {
      // 2. Get my queue entry
      const { data: entry } = await supabase
        .from('opd_queue')
        .select('*')
        .eq('session_id', activeSession.id)
        .eq('patient_id', user.id)
        .single()
      
      setQueueEntry(entry)

      // 3. Count waiting patients before me
      if (entry) {
        const { count } = await supabase
          .from('opd_queue')
          .select('*', { count: 'exact', head: true })
          .eq('session_id', activeSession.id)
          .eq('status', 'waiting')
          .lt('position', entry.position)
        
        setWaitingCount(count || 0)
      }
    }
    setLoading(false)
  }

  const handleJoinQueue = async () => {
    setActionLoading(true)
    try {
      await joinOpdQueue(doctorId)
      fetchStatus()
    } catch (err: any) {
      alert(err.message)
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) return <div className="card p-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>

  if (!session) return null

  if (!queueEntry) {
    return (
      <div className="card p-6 bg-teal-50/50 border-teal-100 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center text-teal-600 shadow-sm">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold">Clinic is now open</p>
            <p className="text-xs text-text-muted">Dr. {session.doctor?.full_name} is consulting patients.</p>
          </div>
        </div>
        <button onClick={handleJoinQueue} disabled={actionLoading} className="btn-primary text-xs py-2 px-6">
          {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Check-in'}
        </button>
      </div>
    )
  }

  const isConsulting = queueEntry.status === 'calling' || queueEntry.status === 'consulting'

  return (
    <div className={`card p-6 overflow-hidden relative transition-all duration-500 ${isConsulting ? 'border-primary bg-primary-light/10 ring-4 ring-primary/5' : 'bg-white'}`}>
      {isConsulting && (
        <div className="absolute top-0 right-0 p-3">
          <span className="flex h-3 w-3 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
          </span>
        </div>
      )}

      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white transition-colors ${isConsulting ? 'bg-primary' : 'bg-teal-600'}`}>
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-extrabold">{isConsulting ? 'Your Turn!' : 'In Queue'}</h4>
            <p className="text-xs text-text-muted">Dr. {session.doctor?.full_name}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-black text-primary">#{queueEntry.position}</p>
          <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Your Ticket</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="p-4 bg-surface rounded-2xl border border-border/50">
          <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-1 flex items-center gap-1.5"><Clock className="w-3 h-3" /> Status</p>
          <p className={`text-sm font-bold ${isConsulting ? 'text-primary' : 'text-text-primary'}`}>
            {isConsulting ? 'Consulting Now' : 'Waiting'}
          </p>
        </div>
        <div className="p-4 bg-surface rounded-2xl border border-border/50">
          <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-1 flex items-center gap-1.5"><Users className="w-3 h-3" /> Behind</p>
          <p className="text-sm font-bold">{waitingCount} Patients</p>
        </div>
      </div>

      {isConsulting && !showLive && (
        <div className="mt-6 p-4 bg-white border border-primary/20 rounded-2xl shadow-sm animate-in slide-in-from-bottom-2">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <p className="text-xs font-bold">Consultation Active</p>
          </div>
          <p className="text-xs text-text-secondary leading-relaxed">Please proceed to the doctor's room. Your live results will appear here as the doctor writes it.</p>
          <button 
            onClick={() => setShowLive(true)}
            className="btn-ghost w-full mt-3 text-xs font-bold py-2"
          >
            Open Live View
          </button>
        </div>
      )}

      {showLive && isConsulting && (
        <div className="mt-6">
          <LiveConsultationView sessionId={session.id} patientId={queueEntry.patient_id} />
          <button 
            onClick={() => setShowLive(false)}
            className="w-full mt-4 text-[10px] font-bold text-text-muted hover:text-primary transition-colors"
          >
            Minimize Live View
          </button>
        </div>
      )}
    </div>
  )
}
