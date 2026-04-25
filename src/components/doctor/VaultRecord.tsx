'use client'

import { FileText } from 'lucide-react'
import { logRecordAccess } from '@/app/doctor/actions'

export default function VaultRecord({ item }: { item: any }) {
  const handleView = async () => {
    // Fire and forget audit log
    logRecordAccess(item.prescription.user_id, item.prescription.id, 'prescription')
    window.open(item.prescription.file_url, '_blank')
  }

  return (
    <div className="card p-4 flex items-center justify-between hover:shadow-md transition-all bg-white group">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-surface group-hover:bg-primary-light flex items-center justify-center transition-colors">
          <FileText className="w-4 h-4 text-text-muted group-hover:text-primary" />
        </div>
        <div>
          <p className="font-bold text-sm truncate max-w-[150px]">{item.prescription.clinic_name || 'Clinical record'}</p>
          <p className="text-[10px] text-text-muted mt-0.5">{item.prescription.prescription_date}</p>
        </div>
      </div>
      <button 
        onClick={handleView}
        className="btn-ghost text-[10px] py-1.5 px-3"
      >
        View
      </button>
    </div>
  )
}
