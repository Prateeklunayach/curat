'use client'

import { useState, useEffect } from 'react'
import { updateLiveConsultation, completeConsultation } from '@/app/doctor/opd-actions'
import { X, Save, Sparkles, Loader2, Thermometer, Activity, Droplets, Plus, Pill } from 'lucide-react'

export default function ConsultationPanel({ session, patient, onClose }: { session: any; patient: any; onClose: () => void }) {
  const [data, setData] = useState({
    diagnosis: '',
    medicines: [{ name: '', dosage: '', duration: '' }],
    notes: '',
    vitals: { hr: '', bp: '', spo2: '' }
  })
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // Auto-sync every 2 seconds if changed
  useEffect(() => {
    const timer = setTimeout(() => {
      syncData()
    }, 2000)
    return () => clearTimeout(timer)
  }, [data])

  const syncData = async () => {
    if (saving) return
    try {
      await updateLiveConsultation(session.id, patient.patient_id, data)
    } catch (err) {
      console.error("Sync error:", err)
    }
  }

  const handleComplete = async () => {
    setSaving(true)
    try {
      await completeConsultation(session.id, patient.patient_id, {
        ...data,
        clinic_name: session.clinic_name
      })
      onClose()
    } catch (err: any) {
      alert(err.message)
    } finally {
      setSaving(false)
    }
  }

  const addMedicine = () => {
    setData({ ...data, medicines: [...data.medicines, { name: '', dosage: '', duration: '' }] })
  }

  const updateMedicine = (index: number, field: string, value: string) => {
    const newMeds = [...data.medicines]
    newMeds[index] = { ...newMeds[index], [field]: value }
    setData({ ...data, medicines: newMeds })
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-end">
      <div className="absolute inset-0 bg-text-primary/10 backdrop-blur-[2px]" onClick={onClose} />
      
      <div className="relative w-full max-w-2xl h-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        <header className="p-6 border-b border-border flex items-center justify-between bg-surface/50">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-primary uppercase tracking-[0.2em]">Live Consultation</p>
              <h3 className="text-xl font-black">{patient.patient?.full_name}</h3>
            </div>
          </div>
          <button onClick={onClose} className="p-2.5 hover:bg-white rounded-xl text-text-muted transition-colors"><X className="w-5 h-5" /></button>
        </header>

        <div className="flex-1 overflow-y-auto p-8 space-y-10 custom-scrollbar">
          {/* Quick Vitals */}
          <section className="space-y-4">
            <h4 className="text-xs font-bold text-text-muted uppercase tracking-widest flex items-center gap-2">
              <Activity className="w-3.5 h-3.5" /> Initial Vitals
            </h4>
            <div className="grid grid-cols-3 gap-4">
              <VitalInput label="HR" value={data.vitals.hr} onChange={v => setData({...data, vitals: {...data.vitals, hr: v}})} unit="bpm" />
              <VitalInput label="BP" value={data.vitals.bp} onChange={v => setData({...data, vitals: {...data.vitals, bp: v}})} unit="mmHg" />
              <VitalInput label="SpO2" value={data.vitals.spo2} onChange={v => setData({...data, vitals: {...data.vitals, spo2: v}})} unit="%" />
            </div>
          </section>

          {/* Diagnosis */}
          <section className="space-y-4">
            <h4 className="text-xs font-bold text-text-muted uppercase tracking-widest">Diagnosis</h4>
            <textarea 
              className="input-field min-h-[80px] text-lg font-bold py-4 bg-primary-light/5 border-primary/10 focus:ring-primary/20"
              placeholder="e.g. Acute Pharyngitis"
              value={data.diagnosis}
              onChange={e => setData({...data, diagnosis: e.target.value})}
            />
          </section>

          {/* Medicines */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-text-muted uppercase tracking-widest">Medicines</h4>
              <button onClick={addMedicine} className="text-xs font-bold text-primary flex items-center gap-1 hover:underline">
                <Plus className="w-3 h-3" /> Add More
              </button>
            </div>
            <div className="space-y-3">
              {data.medicines.map((med, i) => (
                <div key={i} className="flex gap-3 items-end p-4 rounded-2xl border border-border group hover:border-primary/30 transition-all">
                  <div className="flex-1">
                    <label className="text-[10px] font-bold text-text-muted uppercase mb-1 block">Medicine Name</label>
                    <input 
                      className="w-full bg-transparent border-none p-0 text-sm font-bold outline-none placeholder:text-text-muted/30"
                      placeholder="e.g. Amoxicillin 500mg"
                      value={med.name}
                      onChange={e => updateMedicine(i, 'name', e.target.value)}
                    />
                  </div>
                  <div className="w-24">
                    <label className="text-[10px] font-bold text-text-muted uppercase mb-1 block">Dosage</label>
                    <input 
                      className="w-full bg-transparent border-none p-0 text-sm font-bold outline-none placeholder:text-text-muted/30"
                      placeholder="1-0-1"
                      value={med.dosage}
                      onChange={e => updateMedicine(i, 'dosage', e.target.value)}
                    />
                  </div>
                  <div className="w-24">
                    <label className="text-[10px] font-bold text-text-muted uppercase mb-1 block">Duration</label>
                    <input 
                      className="w-full bg-transparent border-none p-0 text-sm font-bold outline-none placeholder:text-text-muted/30"
                      placeholder="5 days"
                      value={med.duration}
                      onChange={e => updateMedicine(i, 'duration', e.target.value)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Notes */}
          <section className="space-y-4">
            <h4 className="text-xs font-bold text-text-muted uppercase tracking-widest">Clinical Notes</h4>
            <textarea 
              className="input-field min-h-[120px] resize-none"
              placeholder="Advice, lifestyle changes, follow-up..."
              value={data.notes}
              onChange={e => setData({...data, notes: e.target.value})}
            />
          </section>
        </div>

        <footer className="p-6 border-t border-border bg-surface/50 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[10px] font-bold text-text-muted italic">
            <Loader2 className="w-3 h-3 animate-spin" />
            Last synced: {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
          <button 
            onClick={handleComplete}
            disabled={saving || !data.diagnosis}
            className="btn-primary py-3 px-10 flex items-center gap-2 shadow-lg shadow-primary/20"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            Finish & Save
          </button>
        </footer>
      </div>
    </div>
  )
}

function VitalInput({ label, value, unit, onChange }: { label: string; value: string; unit: string; onChange: (v: string) => void }) {
  return (
    <div className="p-3.5 bg-surface rounded-2xl border border-border/60 hover:border-primary/20 transition-all">
      <label className="text-[10px] font-bold text-text-muted uppercase block mb-1">{label}</label>
      <div className="flex items-baseline gap-1">
        <input 
          className="w-full bg-transparent border-none p-0 text-base font-black outline-none"
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder="00"
        />
        <span className="text-[10px] font-bold text-text-muted lowercase">{unit}</span>
      </div>
    </div>
  )
}

function Stethoscope(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4.8 2.3A.3.3 0 1 0 5 2a.3.3 0 1 0-.2.3Z"/><path d="M10 2c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2Z"/><path d="M5.8 5.7c.4.3.7.6 1 1"/><path d="M12.8 17.9a3 3 0 1 0-1.6-1.5"/><path d="M17.3 12.9h.1"/><path d="M5 2c0 3.3 2.7 6 6 6s6-2.7 6-6"/><path d="M7.3 14.2c-3.4 2-5.3 5.7-5.3 9.8"/><path d="M10.7 14.2c3.4 2 5.3 5.7 5.3 9.8"/></svg>
  )
}

function CheckCircle2(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
  )
}
