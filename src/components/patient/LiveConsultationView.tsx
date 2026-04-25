'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Sparkles, Pill, Activity, FileText, CheckCircle2, Loader2 } from 'lucide-react'

export default function LiveConsultationView({ sessionId, patientId }: { sessionId: string; patientId: string }) {
  const [liveData, setLiveData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    fetchLiveData()

    // Subscribe to live updates
    const channel = supabase
      .channel('live_consultation_updates')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'opd_live_consultations',
        filter: `session_id=eq.${sessionId} AND patient_id=eq.${patientId}`
      }, (payload: any) => {
        if (payload.eventType === 'DELETE') {
          // This usually means the consultation is complete and moved to permanent records
          setLiveData(null)
          window.location.reload() // Refresh to show the new record in the list
        } else {
          setLiveData(payload.new.data)
        }
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [sessionId, patientId])

  const fetchLiveData = async () => {
    const { data } = await supabase
      .from('opd_live_consultations')
      .select('*')
      .eq('session_id', sessionId)
      .eq('patient_id', patientId)
      .single()
    
    if (data) setLiveData(data.data)
    setLoading(false)
  }

  if (loading) return <div className="p-8 text-center"><Loader2 className="w-5 h-5 animate-spin text-primary mx-auto" /></div>
  if (!liveData) return null

  return (
    <div className="card bg-white shadow-xl shadow-primary/5 border-primary/20 overflow-hidden animate-in zoom-in-95 duration-500">
      <header className="p-6 bg-primary text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold">Live Prescription</h3>
            <p className="text-[10px] text-white/70 uppercase tracking-widest font-bold">In Consultation</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-bold bg-white/10 px-3 py-1.5 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          Syncing Live
        </div>
      </header>

      <div className="p-6 space-y-8">
        {/* Vitals Section */}
        {liveData.vitals && (liveData.vitals.hr || liveData.vitals.bp || liveData.vitals.spo2) && (
          <div className="flex gap-4">
            {liveData.vitals.hr && <VitalChip label="HR" value={liveData.vitals.hr} unit="bpm" />}
            {liveData.vitals.bp && <VitalChip label="BP" value={liveData.vitals.bp} unit="mmHg" />}
            {liveData.vitals.spo2 && <VitalChip label="SpO2" value={liveData.vitals.spo2} unit="%" />}
          </div>
        )}

        {/* Diagnosis */}
        {liveData.diagnosis && (
          <section className="space-y-2">
            <h4 className="text-[10px] font-extrabold text-text-muted uppercase tracking-[0.2em] flex items-center gap-2">
              <Activity className="w-3 h-3 text-primary" /> Diagnosis
            </h4>
            <p className="text-xl font-black text-text-primary leading-tight">{liveData.diagnosis}</p>
          </section>
        )}

        {/* Medicines */}
        {liveData.medicines && liveData.medicines.some((m: any) => m.name) && (
          <section className="space-y-4">
            <h4 className="text-[10px] font-extrabold text-text-muted uppercase tracking-[0.2em] flex items-center gap-2">
              <Pill className="w-3 h-3 text-primary" /> Medicines Advice
            </h4>
            <div className="space-y-3">
              {liveData.medicines.filter((m: any) => m.medicine_name || m.name).map((med: any, i: number) => (
                <div key={i} className="flex items-center gap-4 p-4 bg-surface rounded-2xl border border-border/50">
                  <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-primary shadow-sm">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-sm">{med.medicine_name || med.name}</p>
                    <p className="text-[11px] text-text-muted">{med.dosage} • {med.duration}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Notes */}
        {liveData.notes && (
          <section className="space-y-2 p-4 bg-teal-50/50 rounded-2xl border border-teal-100">
            <h4 className="text-[10px] font-extrabold text-teal-700 uppercase tracking-widest flex items-center gap-2">
              <FileText className="w-3 h-3" /> Doctor's Advice
            </h4>
            <p className="text-sm text-text-secondary leading-relaxed">{liveData.notes}</p>
          </section>
        )}
      </div>

      <footer className="p-4 bg-surface border-t border-border/50 text-center">
        <p className="text-[10px] text-text-muted leading-relaxed">Wait for the doctor to finalize the session. You will receive a downloadable PDF instantly.</p>
      </footer>
    </div>
  )
}

function VitalChip({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="flex-1 p-3 bg-surface rounded-2xl border border-border/50 text-center">
      <p className="text-[9px] font-extrabold text-text-muted uppercase mb-0.5">{label}</p>
      <div className="flex items-baseline justify-center gap-0.5">
        <p className="text-sm font-black">{value}</p>
        <span className="text-[8px] font-bold text-text-muted lowercase">{unit}</span>
      </div>
    </div>
  )
}
