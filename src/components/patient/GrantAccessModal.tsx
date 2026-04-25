'use client'
import { useState } from 'react'
import { grantDoctorAccess } from '@/app/patient/records/actions'
import { X, Search, ShieldCheck, Loader2, User } from 'lucide-react'

export default function GrantAccessModal({ prescription, doctors, onClose }: { prescription: any; doctors: any[]; onClose: () => void }) {
  const [loadingDoctor, setLoadingDoctor] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const handleGrant = async (doctorId: string) => {
    setLoadingDoctor(doctorId)
    try {
      await grantDoctorAccess(prescription.id, doctorId)
      onClose()
    } catch (err: any) {
      alert("Error: " + err.message)
    } finally {
      setLoadingDoctor(null)
    }
  }

  const filtered = doctors.filter(d => d.full_name?.toLowerCase().includes(search.toLowerCase()) || d.specialization?.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-text-primary/20 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-[32px] shadow-2xl overflow-hidden border border-border animate-in zoom-in-95 duration-200">
        <header className="p-6 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-light rounded-2xl flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-bold text-lg leading-tight">Share Record</h3>
              <p className="text-xs text-text-muted mt-0.5">Grant temporary access to a doctor</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-surface rounded-xl text-text-muted transition-colors"><X className="w-5 h-5" /></button>
        </header>

        <div className="p-6 space-y-6">
          <div className="p-4 bg-surface rounded-2xl border border-border/50">
            <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-1">Sharing Document</p>
            <p className="text-sm font-bold truncate">{prescription.clinic_name || 'Medical Prescription'}</p>
          </div>

          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <input 
              type="text" 
              placeholder="Search doctor or specialty..." 
              className="input-field pl-11"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1 custom-scrollbar">
            {filtered.length === 0 ? (
              <p className="p-8 text-center text-sm text-text-muted">No verified doctors found.</p>
            ) : (
              filtered.map(doc => (
                <div key={doc.id} className="flex items-center justify-between p-3 rounded-2xl border border-border hover:border-primary/30 hover:bg-primary/[0.01] transition-all group">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-surface group-hover:bg-primary-light flex items-center justify-center transition-colors">
                      <User className="w-5 h-5 text-text-muted group-hover:text-primary transition-colors" />
                    </div>
                    <div>
                      <p className="text-sm font-bold">Dr. {doc.full_name}</p>
                      <p className="text-[10px] text-text-muted font-medium uppercase tracking-wider">{doc.specialization}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleGrant(doc.id)} 
                    disabled={loadingDoctor !== null}
                    className="btn-ghost text-[11px] py-1.5 px-4 font-bold disabled:opacity-50"
                  >
                    {loadingDoctor === doc.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Grant'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
        
        <div className="p-6 bg-surface/50 text-center">
          <p className="text-[10px] text-text-muted flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3 h-3 text-primary" />
            Your data is shared securely via encrypted session links.
          </p>
        </div>
      </div>
    </div>
  )
}
