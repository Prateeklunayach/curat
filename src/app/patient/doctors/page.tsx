import { createClient } from '@/utils/supabase/server'
import { ArrowLeft, Star, MapPin, Calendar, Search } from 'lucide-react'
import Link from 'next/link'

export default async function DoctorsPage() {
  const supabase = await createClient()
  const { data: doctors } = await supabase.from('doctor_profiles').select('*').eq('verification_status', 'verified').order('full_name')

  return (
    <div className="min-h-screen bg-surface p-5 md:p-10 max-w-4xl mx-auto">
      <Link href="/patient" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-primary transition-colors mb-6">
        <ArrowLeft className="w-4 h-4" /> Back
      </Link>

      <header className="mb-6">
        <h1 className="text-3xl font-extrabold tracking-tight mb-1">Find Your <span className="text-primary">Specialist</span></h1>
        <p className="text-text-secondary text-sm">Browse verified doctors and book appointments.</p>
      </header>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
        <input type="text" placeholder="Search name, specialty or clinic..." className="input-field pl-12" />
      </div>

      {/* Filter Chips */}
      <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
        <span className="chip chip-active">All Doctors</span>
        <span className="chip chip-inactive">Cardiologists</span>
        <span className="chip chip-inactive">Dermatologists</span>
        <span className="chip chip-inactive">Neurologists</span>
        <span className="chip chip-inactive">Pediatricians</span>
      </div>

      {(!doctors || doctors.length === 0) ? (
        <div className="card p-16 text-center">
          <p className="text-text-muted">No verified doctors available yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {doctors.map(doc => (
            <div key={doc.id} className="card p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
              {/* Avatar */}
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl shrink-0">
                {doc.full_name?.[0]}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <h3 className="font-bold text-base truncate">Dr. {doc.full_name}</h3>
                  <span className="badge bg-primary-light text-primary-dark">
                    <Star className="w-3 h-3" /> {(4 + Math.random()).toFixed(1)}
                  </span>
                </div>
                <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">{doc.specialization}</p>
                <div className="flex items-center gap-4 text-xs text-text-muted">
                  {doc.clinic_name && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{doc.clinic_name}</span>}
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{doc.experience_years || '5'}+ yrs</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-2 shrink-0">
                <button className="btn-primary text-xs py-2 px-5">Book Now</button>
                <button className="btn-ghost text-xs py-1.5 px-5">Details</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* AI CTA */}
      <div className="card p-6 mt-8 flex items-center gap-5 bg-primary-light/30 border-primary/10">
        <div className="flex-1">
          <h4 className="font-bold mb-1">Can't find what you need?</h4>
          <p className="text-xs text-text-secondary leading-relaxed">Our system can help you find the right specialist based on your symptoms.</p>
        </div>
        <button className="btn-ghost whitespace-nowrap font-bold">Try Symptom Scan</button>
      </div>
    </div>
  )
}
