'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useSearchParams } from 'next/navigation'
import { 
  UserCircle2, Clock, CheckCircle2, Activity, ChevronRight, Droplet, 
  FileText, History, PenTool, XCircle, PlusCircle, Printer, Download, 
  Pill, Share2, Sparkles, User, Info, Loader2, Square, Play, Users, 
  Heart, Stethoscope
} from 'lucide-react'
import { useReactToPrint } from 'react-to-print'
import WritingPad from './WritingPad'
import { 
  startOpdSession, 
  endOpdSession, 
  updateLiveConsultation, 
  completeConsultation 
} from '@/app/doctor/opd-actions'
import { cn } from '@/lib/utils'
import { StatsCard } from '@/components/dashboard/Cards'

type Appointment = {
  id: string
  patient_id: string
  position: number
  patient?: {
    full_name: string
    email?: string
  }
  status: 'waiting' | 'calling' | 'consulting' | 'completed'
  reason?: string
}

export default function OpdQueueManager({ doctorId }: { doctorId: string }) {
  const [session, setSession] = useState<any>(null)
  const [queue, setQueue] = useState<Appointment[]>([])
  const [activePatient, setActivePatient] = useState<Appointment | null>(null)
  const [activeTab, setActiveTab] = useState<'overview' | 'write' | 'prescription'>('overview')
  const [patientProfile, setPatientProfile] = useState<any>(null)
  const [patientHistory, setPatientHistory] = useState<any[]>([])
  const [loadingData, setLoadingData] = useState(false)
  const [diagnosis, setDiagnosis] = useState('')
  const [rxNotes, setRxNotes] = useState('')
  const [prescribedMeds, setPrescribedMeds] = useState<any[]>([])
  const [medSearch, setMedSearch] = useState('')
  const [medSearchResults, setMedSearchResults] = useState<any[]>([])
  const [savingRx, setSavingRx] = useState(false)
  const [aiProcessing, setAiProcessing] = useState(false)
  const [shareStatus, setShareStatus] = useState<'idle' | 'sharing' | 'shared'>('idle')
  const [loading, setLoading] = useState(true)

  const contentRef = useRef<HTMLDivElement>(null)
  const handlePrint = useReactToPrint({ contentRef }) as unknown as () => void
  const supabase = createClient()
  const searchParams = useSearchParams()
  const initialPatientId = searchParams.get('patient_id')

  // Initial Fetch & Real-time setup
  useEffect(() => {
    fetchActiveSession()
    
    const channel = supabase
      .channel('opd_queue_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'opd_queue' }, () => {
        fetchQueue()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [doctorId])

  useEffect(() => {
    if (!medSearch) { setMedSearchResults([]); return }
    const searchMeds = async () => {
      const { data } = await supabase.from('medicines').select('*').ilike('name', `%${medSearch}%`).limit(5)
      if (data) setMedSearchResults(data)
    }
    const timer = setTimeout(searchMeds, 300)
    return () => clearTimeout(timer)
  }, [medSearch])

  const fetchActiveSession = async () => {
    const { data } = await supabase
      .from('opd_sessions')
      .select('*')
      .eq('doctor_id', doctorId)
      .eq('status', 'active')
      .single()
    
    setSession(data)
    if (data) fetchQueue(data.id)
    setLoading(false)
  }

  const fetchQueue = async (sId?: string) => {
    const sessionId = sId || session?.id
    if (!sessionId) return
    const { data } = await supabase
      .from('opd_queue')
      .select('*, patient:profiles(full_name, email)')
      .eq('session_id', sessionId)
      .neq('status', 'completed')
      .order('position', { ascending: true })
    
    const formattedQueue = (data || []).map(q => ({
      ...q,
      patient_profiles: q.patient // for compatibility with provided snippet
    }))
    
    setQueue(formattedQueue)
  }

  const handlePatientClick = async (item: Appointment) => {
    setActivePatient(item)
    setActiveTab('overview')
    setLoadingData(true)
    setPatientProfile(null)
    setPatientHistory([])
    setShareStatus('idle')
    setDiagnosis('')
    setRxNotes('')
    setPrescribedMeds([])

    // Update status to consulting if currently waiting/calling
    if (item.status !== 'consulting') {
      await supabase.from('opd_queue').update({ status: 'consulting' }).eq('id', item.id)
    }

    if (item.patient_id) {
      try {
        const [ { data: pProfile }, { data: pRx } ] = await Promise.all([
          supabase.from('profiles').select('*').eq('id', item.patient_id).single(),
          supabase.from('prescriptions').select('*').eq('user_id', item.patient_id).order('created_at', { ascending: false }).limit(3)
        ])
        if (pProfile) setPatientProfile(pProfile)
        if (pRx) setPatientHistory(pRx)
      } catch (err) { console.error(err) }
    }
    setLoadingData(false)
  }

  const handleAIRecognize = (result: any) => {
    // In a real scenario, this would be an AI parsing result
    // for this integration we just handle the callback
    setAiProcessing(false)
    if (result.diagnosis) setDiagnosis(result.diagnosis)
    if (result.medicines?.length > 0) {
      const newMeds = result.medicines.map((name: string) => ({
        id: Date.now().toString() + Math.random(),
        medicine_name: name,
        dosage: '',
        frequency: { morning: false, afternoon: false, night: false },
        duration: '',
      }))
      setPrescribedMeds(prev => [...prev, ...newMeds])
    }
    setActiveTab('prescription')
  }

  const addMedicine = (medName: string, id?: string) => {
    setPrescribedMeds([...prescribedMeds, {
      id: Date.now().toString(), medicine_id: id, medicine_name: medName,
      dosage: '', frequency: { morning: false, afternoon: false, night: false }, duration: ''
    }])
    setMedSearch('')
    setMedSearchResults([])
  }

  const handleSharePrescription = async () => {
    if (!activePatient || !session) return
    setShareStatus('sharing')
    try {
      await updateLiveConsultation(session.id, activePatient.patient_id, {
        diagnosis,
        medicines: prescribedMeds,
        clinic_name: session.clinic_name
      })
      setShareStatus('shared')
      setTimeout(() => setShareStatus('idle'), 3000)
    } catch (err) {
      console.error(err)
      setShareStatus('idle')
    }
  }

  const handleMarkDone = async () => {
    if (!activePatient || !session) return
    setSavingRx(true)
    try {
      await completeConsultation(session.id, activePatient.patient_id, {
        diagnosis,
        medicines: prescribedMeds,
        clinic_name: session.clinic_name
      })
      setActivePatient(null)
      fetchQueue()
    } catch (err) {
      alert("Failed to complete consultation.")
    } finally {
      setSavingRx(false)
    }
  }

  if (loading) return <div className="p-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>

  if (!session) {
    return (
      <div className="card p-12 text-center bg-white border-dashed">
        <Users className="w-12 h-12 text-text-muted/20 mx-auto mb-4" />
        <h3 className="text-lg font-bold mb-2">No Active Session</h3>
        <p className="text-sm text-text-muted mb-8 max-w-xs mx-auto">Start an OPD session to begin calling patients from your queue.</p>
        <button 
           onClick={() => startOpdSession('Main Clinic').then(setSession)} 
           className="btn-primary flex items-center gap-2 mx-auto px-8"
        >
          <Play className="w-4 h-4 fill-current" /> Start Session
        </button>
      </div>
    )
  }

  return (
    <div className="flex h-[820px] overflow-hidden bg-white rounded-3xl border border-border shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* === LEFT: Queue === */}
      <div className="w-[320px] flex-shrink-0 flex flex-col border-r border-border bg-surface/50">
        <div className="p-6 pb-4">
          <div className="flex items-center justify-between mb-4">
             <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
                  <Activity size={20} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-text-primary uppercase tracking-wider">Queue</h2>
                  <p className="text-[10px] font-black text-text-muted uppercase tracking-[0.15em]">{queue.length} Patients</p>
                </div>
             </div>
             <button onClick={() => endOpdSession(session.id).then(() => setSession(null))} className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors">
                <Square size={16} className="fill-current" />
             </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-6 custom-scrollbar">
          {queue.map((item) => {
            const isActive = activePatient?.id === item.id
            return (
              <button
                key={item.id}
                onClick={() => handlePatientClick(item)}
                className={cn(
                  "w-full text-left p-4 rounded-2xl mb-2 transition-all flex items-center gap-4",
                  isActive 
                    ? "bg-white border-2 border-primary shadow-xl shadow-primary/5 translate-x-1" 
                    : "bg-white/40 border border-border/50 hover:bg-white hover:border-border hover:shadow-sm"
                )}
              >
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs shrink-0 transition-colors",
                  isActive ? "bg-primary text-white" : "bg-surface text-text-muted border border-border"
                )}>
                  {item.position}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={cn(
                    "text-sm font-bold truncate",
                    isActive ? "text-primary-dark" : "text-text-primary"
                  )}>{item.patient?.full_name || 'Patient'}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={cn(
                      "badge text-[9px] py-0.5",
                      item.status === 'consulting' ? "bg-primary-light text-primary" : "bg-amber-50 text-amber-600"
                    )}>
                       {item.status.toUpperCase()}
                    </span>
                  </div>
                </div>
                <ChevronRight size={16} className={isActive ? "text-primary" : "text-text-muted"} />
              </button>
            )
          })}
        </div>
      </div>

      {/* === RIGHT: Patient Content === */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {activePatient ? (
          <>
            {/* Header */}
            <div className="p-6 px-8 border-b border-border flex justify-between items-center bg-white">
                <div className="flex items-center gap-5">
                    <div className="w-14 h-14 rounded-2xl bg-primary-light text-primary flex items-center justify-center text-xl font-black shadow-inner shadow-primary/10">
                        {(patientProfile?.full_name || 'P').charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-text-primary letter-tight">
                            {patientProfile?.full_name || 'Unknown Patient'}
                        </h2>
                        <div className="flex gap-2 mt-1">
                            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface text-text-muted text-[10px] font-bold">
                                <User size={10} /> {patientProfile?.email || 'N/A'}
                            </span>
                            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary-light text-primary text-[10px] font-black uppercase tracking-wider">
                                <Info size={10} /> Token #{activePatient.position}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button 
                        onClick={handleSharePrescription}
                        disabled={prescribedMeds.length === 0 || shareStatus === 'sharing'}
                        className={cn(
                            "btn-primary py-2.5 px-6 text-xs flex items-center gap-2 shadow-lg transition-all",
                            shareStatus === 'shared' ? "bg-teal-600 shadow-teal-200" : "shadow-primary/20"
                        )}
                    >
                        {shareStatus === 'shared' ? <><CheckCircle2 size={16} /> Shared Live</> : <><Share2 size={16} /> Share Rx Live</>}
                    </button>
                    <button 
                        onClick={handleMarkDone}
                        disabled={savingRx}
                        className="btn-outline py-2.5 px-6 text-xs"
                    >
                        {savingRx ? <Loader2 size={16} className="animate-spin" /> : 'Complete Visit'}
                    </button>
                </div>
            </div>

            {/* Tabs */}
            <div className="px-8 border-b border-border flex gap-8 bg-white/50">
              {[
                { id: 'overview' as const, label: 'Overview' },
                { id: 'write' as const, label: 'Handwriting Pad' },
                { id: 'prescription' as const, label: 'Review & Edit' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "py-4 px-1 text-[11px] font-black uppercase tracking-[0.2em] transition-all border-b-2",
                    activeTab === tab.id ? "text-primary border-primary" : "text-text-muted border-transparent hover:text-text-primary"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
              {activeTab === 'overview' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-8 space-y-8">
                        <div>
                            <h3 className="label italic">Reason for Consult</h3>
                            <div className="card p-6 bg-surface/50 border-border">
                               <p className="text-sm text-text-secondary leading-relaxed font-medium">
                                 {activePatient.reason || "General checkup requested."}
                               </p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <h3 className="label flex items-center gap-2"><History className="w-3 h-3" /> Recent History</h3>
                            <div className="space-y-3">
                                {patientHistory.length > 0 ? patientHistory.map(rx => (
                                    <div key={rx.id} className="card p-4 flex items-center justify-between hover:border-primary/20 hover:bg-primary-light/[0.02] group">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-surface group-hover:bg-primary-light flex items-center justify-center text-text-muted group-hover:text-primary transition-colors">
                                                <FileText size={18} />
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-text-primary">{rx.diagnosis || 'Clinical Record'}</p>
                                                <p className="text-[10px] text-text-muted font-bold mt-0.5">{new Date(rx.prescription_date).toLocaleDateString(undefined, { dateStyle: 'long' })}</p>
                                            </div>
                                        </div>
                                        <ChevronRight size={16} className="text-border group-hover:text-primary group-hover:translate-x-1 transition-all" />
                                    </div>
                                )) : (
                                    <div className="p-12 text-center card bg-surface/30 border-dashed border-2">
                                        <p className="text-xs text-text-muted font-bold uppercase tracking-widest">No matching records</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-4 space-y-6">
                        <div className="card p-6 bg-primary-light/10 border-primary/10">
                           <h3 className="text-sm font-bold text-primary-dark mb-2">Ready to consult?</h3>
                           <p className="text-[11px] text-text-secondary mb-6 leading-relaxed">
                             Start writing or review past records. Prescriptions shared "Live" will appear on the patient's phone instantly.
                           </p>
                           <button 
                            onClick={() => setActiveTab('write')}
                            className="btn-primary w-full py-3 text-xs flex items-center justify-center gap-2 group shadow-lg shadow-primary/20"
                           >
                             <PenTool size={16} className="group-hover:rotate-12 transition-transform" /> Start Writing Pad
                           </button>
                        </div>
                    </div>
                </div>
              ) : activeTab === 'write' ? (
                <div className="h-full flex flex-col">
                   <WritingPad medicineName={medSearch || (activePatient.patient?.full_name || 'Patient')} onSave={handleAIRecognize} saveStatus={aiProcessing ? 'saving' : 'idle'} />
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Prescription Editor */}
                    <div className="lg:col-span-7 space-y-6">
                        <div className="card p-6 bg-white">
                            <h3 className="label mb-4">Diagnosis</h3>
                            <input className="input-field" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="Enter primary diagnosis..." />
                        </div>

                        <div className="card p-6 bg-white">
                            <h3 className="label mb-4">Medications</h3>
                            <div className="relative mb-6">
                                <input className="input-field" placeholder="Search or add medication..." value={medSearch} onChange={(e) => setMedSearch(e.target.value)} />
                                {medSearchResults.length > 0 && (
                                    <div className="absolute top-full left-0 right-0 z-50 bg-white border border-border rounded-2xl mt-2 p-1 shadow-2xl animate-in fade-in zoom-in-95">
                                        {medSearchResults.map(m => (
                                            <button key={m.id} onClick={() => addMedicine(m.name, m.id)} className="w-full p-3 text-left text-xs font-bold hover:bg-primary-light hover:text-primary rounded-xl transition-colors">{m.name}</button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="space-y-3">
                                {prescribedMeds.map((med, idx) => (
                                    <div key={med.id} className="p-4 rounded-2xl bg-surface border border-border group hover:border-primary/30 transition-all">
                                        <div className="flex items-center justify-between mb-4">
                                            <p className="text-xs font-bold text-text-primary flex items-center gap-2">
                                                <Pill size={14} className="text-primary" /> {med.medicine_name}
                                            </p>
                                            <button onClick={() => setPrescribedMeds(prev => prev.filter((_, i) => i !== idx))} className="text-text-muted hover:text-red-500"><XCircle size={14} /></button>
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <input className="input-field py-2 text-xs" placeholder="Dosage" value={med.dosage} onChange={(e) => { const n = [...prescribedMeds]; n[idx].dosage = e.target.value; setPrescribedMeds(n) }} />
                                            <input className="input-field py-2 text-xs" placeholder="Duration" value={med.duration} onChange={(e) => { const n = [...prescribedMeds]; n[idx].duration = e.target.value; setPrescribedMeds(n) }} />
                                        </div>
                                    </div>
                                ))}
                                {prescribedMeds.length === 0 && (
                                    <div className="text-center py-8 card border-dashed bg-surface/50">
                                        <PlusCircle size={24} className="mx-auto text-text-muted/20 mb-2" />
                                        <p className="text-[10px] font-black text-text-muted uppercase tracking-widest">Add First Medicine</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="card p-6 bg-white">
                             <h3 className="label mb-4">Clinical Summary</h3>
                             <textarea className="input-field min-h-[100px] resize-none" value={rxNotes} onChange={(e) => setRxNotes(e.target.value)} placeholder="Clinical instructions or observations..." />
                        </div>
                    </div>

                    {/* PDF Preview */}
                    <div className="lg:col-span-5 lg:sticky lg:top-0 bg-surface rounded-3xl p-4 space-y-4">
                        <div className="flex items-center justify-between px-2">
                           <span className="text-[10px] font-black uppercase text-text-muted tracking-widest">Preview</span>
                           <button onClick={handlePrint} className="flex items-center gap-1.5 text-xs font-black text-primary hover:underline">
                              <Printer size={14} /> Print PDF
                           </button>
                        </div>
                        
                        <div className="bg-white rounded-2xl shadow-2xl p-10 min-h-[600px] flex flex-col relative" ref={contentRef}>
                            <div className="border-b-2 border-text-primary pb-6 mb-8">
                                <h1 className="text-lg font-black text-primary-dark uppercase tracking-tighter">{session.clinic_name}</h1>
                                <p className="text-xs font-bold text-text-primary mt-0.5">Dr. {diagnosis || 'Medical Center'}</p>
                                <p className="text-[9px] text-text-muted font-bold mt-0.5 tracking-wider uppercase">OPD Consultation Record</p>
                            </div>
                            
                            <div className="grid grid-cols-3 gap-6 text-[10px] mb-10 bg-surface/50 p-4 rounded-xl border border-border">
                                <div><p className="text-text-muted font-black uppercase tracking-widest mb-1">Patient</p><p className="font-bold">{patientProfile?.full_name}</p></div>
                                <div><p className="text-text-muted font-black uppercase tracking-widest mb-1">Token</p><p className="font-bold">#{activePatient.position}</p></div>
                                <div><p className="text-text-muted font-black uppercase tracking-widest mb-1">Date</p><p className="font-bold">{new Date().toLocaleDateString()}</p></div>
                            </div>

                            <div className="space-y-8 flex-1">
                                <div className="space-y-2">
                                    <p className="text-[9px] font-black text-primary uppercase tracking-widest border-b border-border pb-1">Diagnosis</p>
                                    <p className="text-sm font-bold leading-relaxed">{diagnosis || 'General Observation'}</p>
                                </div>

                                <div className="space-y-4">
                                    <p className="text-[9px] font-black text-primary uppercase tracking-widest border-b border-border pb-1">Medicines</p>
                                    <div className="space-y-4">
                                        {prescribedMeds.map((med, i) => (
                                            <div key={i} className="flex justify-between items-start">
                                               <div>
                                                   <p className="text-xs font-bold uppercase">{med.medicine_name}</p>
                                                   <p className="text-[10px] text-text-muted font-medium mt-0.5">{med.dosage} • {med.duration}</p>
                                               </div>
                                               <div className="bg-text-primary text-white text-[9px] font-black px-2 py-0.5 rounded tracking-tighter">1—0—1</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="mt-12 pt-8 border-t border-border flex justify-between items-end">
                                <div className="text-[8px] font-bold text-text-muted uppercase tracking-widest leading-relaxed">
                                   Digital Record Generated by Curator<br/>Verified Clinical Terminal
                                </div>
                                <div className="text-center">
                                    <div className="w-24 h-[1px] bg-border mb-2" />
                                    <p className="text-[9px] font-black uppercase tracking-widest">Signature</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center bg-surface/30">
            <div className="w-20 h-20 rounded-3xl bg-white flex items-center justify-center border border-border shadow-2xl mb-8 animate-bounce transition-all duration-1000">
                <Clock size={32} className="text-border" />
            </div>
            <h2 className="text-lg font-black text-text-primary uppercase tracking-widest mb-2">Clinical Queue</h2>
            <p className="text-xs text-text-muted font-bold uppercase tracking-[0.2em] text-center max-w-[240px] leading-relaxed">
                Select a patient from the waiting list to begin real-time consultation.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
