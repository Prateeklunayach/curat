'use client'
import { useState } from 'react'
import { FileText, MoreVertical, Share2, Eye, Calendar, Building2, ChevronRight } from 'lucide-react'
import GrantAccessModal from './GrantAccessModal'

export default function RecordsList({ prescriptions, doctors }: { prescriptions: any[]; doctors: any[] }) {
  const [selectedP, setSelectedP] = useState<any | null>(null)

  return (
    <div className="space-y-3">
      {(!prescriptions || prescriptions.length === 0) ? (
        <div className="p-12 text-center bg-surface/50 rounded-3xl border-2 border-dashed border-border/50">
          <FileText className="w-10 h-10 text-text-muted/20 mx-auto mb-4" />
          <p className="text-sm font-medium text-text-muted">No records found. Upload your first prescription above.</p>
        </div>
      ) : (
        prescriptions.map(p => (
          <div key={p.id} className="group flex items-center gap-4 p-4 rounded-3xl border border-border/60 hover:border-primary/30 hover:shadow-sm hover:shadow-primary/5 transition-all bg-white relative overflow-hidden">
            {/* Icon */}
            <div className="w-12 h-12 rounded-2xl bg-surface group-hover:bg-primary-light flex items-center justify-center shrink-0 transition-colors">
              <FileText className="w-5 h-5 text-text-muted group-hover:text-primary transition-colors" />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <h4 className="font-bold text-sm truncate">{p.clinic_name || 'Medical Clinic'}</h4>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-lg bg-surface text-text-muted uppercase tracking-wider group-hover:bg-primary-light group-hover:text-primary transition-colors">
                  {p.prescription_date ? new Date(p.prescription_date).getFullYear() : 'N/A'}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-text-muted">
                <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{p.prescription_date || 'Unknown date'}</span>
                {p.diagnosis && <span className="flex items-center gap-1">• {p.diagnosis}</span>}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button 
                onClick={() => setSelectedP(p)}
                className="p-2.5 rounded-xl bg-primary-light text-primary hover:bg-primary hover:text-white transition-all shadow-sm shadow-primary/10"
                title="Share with Doctor"
              >
                <Share2 className="w-4 h-4" />
              </button>
              <a 
                href={p.file_url} 
                target="_blank" 
                className="p-2.5 rounded-xl bg-surface text-text-secondary hover:bg-white hover:border-border border border-transparent transition-all"
                title="View Document"
              >
                <Eye className="w-4 h-4" />
              </a>
            </div>
            
            <ChevronRight className="w-4 h-4 text-text-muted group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
          </div>
        ))
      )}

      {selectedP && (
        <GrantAccessModal 
          prescription={selectedP} 
          doctors={doctors} 
          onClose={() => setSelectedP(null)} 
        />
      )}
    </div>
  )
}
