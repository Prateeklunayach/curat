'use client'
import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Upload, FileUp, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'

export default function RecordUpload() {
  const [file, setFile] = useState<File | null>(null)
  const [type, setType] = useState<'prescription' | 'lab_report'>('prescription')
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const supabase = createClient()

  const handleUpload = async () => {
    if (!file) return
    setLoading(true)
    setStatus('idle')
    try {
      const bucket = type === 'prescription' ? 'prescriptions' : 'lab-reports'
      const { data: { user } } = await supabase.auth.getUser()
      const path = `${user!.id}/${Date.now()}_${file.name}`
      const { error } = await supabase.storage.from(bucket).upload(path, file)
      if (error) throw new Error(error.message)
      const { data: urlData, error: urlError } = await supabase.storage.from(bucket).createSignedUrl(path, 3600)
      if (urlError) throw new Error(urlError.message)
      const res = await fetch('/api/ai/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ file_url: urlData!.signedUrl, type })
      })
      if (!res.ok) throw new Error('Failed to parse document')
      setStatus('success')
      setFile(null)
      setTimeout(() => setStatus('idle'), 4000)
    } catch {
      setStatus('error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Type Toggle */}
      <div className="flex gap-2 p-1 bg-surface rounded-2xl">
        {(['prescription', 'lab_report'] as const).map(t => (
          <button
            key={t}
            onClick={() => setType(t)}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all ${type === t ? 'bg-white text-primary shadow-sm' : 'text-text-muted hover:text-text-primary'}`}
          >
            {t === 'prescription' ? 'Prescription' : 'Lab Report'}
          </button>
        ))}
      </div>

      {/* Dropzone */}
      <label className="flex flex-col items-center justify-center min-h-[180px] border-2 border-dashed border-border rounded-3xl cursor-pointer hover:border-primary/40 hover:bg-primary/[0.01] transition-all group relative overflow-hidden">
        {file ? (
          <div className="flex flex-col items-center gap-3 p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-primary-light flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-text-primary font-bold truncate max-w-[200px]">{file.name}</p>
              <p className="text-[11px] text-text-muted mt-0.5">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
            </div>
            <button onClick={(e) => { e.preventDefault(); setFile(null); }} className="text-xs font-bold text-red-500 hover:underline">Remove</button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-surface group-hover:bg-primary-light flex items-center justify-center transition-colors">
              <FileUp className="w-6 h-6 text-text-muted group-hover:text-primary transition-colors" />
            </div>
            <div>
              <p className="text-sm font-bold">Select record to scan</p>
              <p className="text-[11px] text-text-muted mt-0.5">Images or PDF up to 10MB</p>
            </div>
          </div>
        )}
        <input type="file" className="hidden" onChange={e => setFile(e.target.files?.[0] || null)} accept="image/*,application/pdf" />
      </label>

      {/* Status */}
      {status === 'success' && (
        <div className="flex items-center gap-3 p-4 bg-primary-light/50 border border-primary/10 rounded-2xl text-xs text-primary-dark font-medium animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4" /> Analyzed and filed successfully.
        </div>
      )}
      {status === 'error' && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-2xl text-xs text-red-600 font-medium animate-in fade-in slide-in-from-top-2">
          <AlertCircle className="w-4 h-4" /> Failed to analyze. Please try again.
        </div>
      )}

      <button disabled={!file || loading} onClick={handleUpload} className="btn-primary w-full py-4 flex items-center justify-center gap-2 shadow-lg shadow-primary/20 disabled:shadow-none">
        {loading ? <><Loader2 className="w-5 h-5 animate-spin" /> AI Analyzing...</> : <><Upload className="w-5 h-5" /> Start AI Scan</>}
      </button>
    </div>
  )
}
