'use client'
import { useState } from 'react'
import { resolveAccessRequest } from '@/app/doctor/actions'
import { FileText, Check, X, Loader2, Calendar, Building2 } from 'lucide-react'

type AccessRequest = { id: string; prescription: any }

export default function AccessManager({ pendingRequests }: { pendingRequests: AccessRequest[] }) {
  const [loadingId, setLoadingId] = useState<string | null>(null)

  const handleResolution = async (id: string, status: 'approved' | 'rejected') => {
    setLoadingId(id)
    try { await resolveAccessRequest(id, status) } catch (err: any) { alert("Error: " + err.message) } finally { setLoadingId(null) }
  }

  if (pendingRequests.length === 0) {
    return (
      <div className="p-12 text-center">
        <FileText className="w-8 h-8 text-gray-300 mx-auto mb-3" />
        <p className="text-sm text-text-muted">No pending requests.</p>
      </div>
    )
  }

  return (
    <div className="divide-y divide-border">
      {pendingRequests.map(req => (
        <div key={req.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50 transition-colors">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary-light flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="font-medium text-sm">Prescription Access</p>
              <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-text-muted">
                <span className="flex items-center gap-1"><Building2 className="w-3 h-3" />{req.prescription?.clinic_name || 'Practice'}</span>
                <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{req.prescription?.prescription_date || 'N/A'}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => handleResolution(req.id, 'rejected')} disabled={loadingId !== null}
              className="p-2 rounded-lg border border-border hover:bg-red-50 hover:border-red-200 hover:text-red-500 transition-all text-text-muted disabled:opacity-40">
              {loadingId === req.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
            </button>
            <button onClick={() => handleResolution(req.id, 'approved')} disabled={loadingId !== null}
              className="p-2 rounded-lg bg-primary-light text-primary hover:bg-primary hover:text-white border border-primary/20 transition-all disabled:opacity-40">
              {loadingId === req.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
