import { createClient } from '@/utils/supabase/server'
import RecordUpload from '@/components/patient/RecordUpload'
import RecordsList from '@/components/patient/RecordsList'
import { ArrowLeft, FolderOpen, Search, Filter } from 'lucide-react'
import Link from 'next/link'

export default async function PatientRecordsPage() {
  const supabase = await createClient()
  const { data: doctors } = await supabase.from('doctor_profiles').select('id, full_name, specialization').eq('verification_status', 'verified').order('full_name')
  const { data: prescriptions } = await supabase.from('prescriptions').select('*').order('created_at', { ascending: false })

  return (
    <div className="min-h-screen bg-surface p-5 md:p-10 max-w-6xl mx-auto">
      <Link href="/patient" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-primary transition-colors mb-6 font-medium">
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </Link>

      <header className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center">
            <FolderOpen className="w-5 h-5 text-primary" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">Medical <span className="text-primary">Records</span></h1>
        </div>
        <p className="text-text-secondary text-sm">Upload, analyze and share your health documents securely.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Upload */}
        <div className="lg:col-span-4 lg:sticky lg:top-10">
          <div className="card p-6 bg-white border-primary/10 shadow-sm shadow-primary/5">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
              <span className="w-1.5 h-6 bg-primary rounded-full" />
              Upload New
            </h3>
            <RecordUpload />
          </div>
        </div>

        {/* Right Column: List */}
        <div className="lg:col-span-8">
          <div className="card bg-white p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                <input type="text" placeholder="Search records, clinics, medicines..." 
                  className="w-full bg-surface border-none rounded-2xl pl-10 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary-light transition-all" />
              </div>
              <button className="btn-outline text-xs py-2 px-4 flex items-center gap-2 whitespace-nowrap">
                <Filter className="w-3.5 h-3.5" /> Filters
              </button>
              <div className="bg-primary/5 text-primary-dark text-xs font-bold px-3 py-1.5 rounded-full border border-primary/10">
                {prescriptions?.length || 0} Records
              </div>
            </div>

            <RecordsList prescriptions={prescriptions || []} doctors={doctors || []} />
          </div>
        </div>
      </div>
    </div>
  )
}
