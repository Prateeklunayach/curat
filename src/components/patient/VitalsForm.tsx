'use client'
import { submitVitals } from '@/app/patient/vitals-actions'
import { Activity, Heart, Droplets, Thermometer, Weight, Wind, Save, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function VitalsForm() {
  return (
    <div className="min-h-screen bg-surface p-5 md:p-10 max-w-2xl mx-auto">
      <Link href="/patient/health" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-primary transition-colors mb-8 font-medium">
        <ArrowLeft className="w-4 h-4" /> Back to Health
      </Link>

      <header className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-11 h-11 bg-primary rounded-2xl flex items-center justify-center shadow-lg shadow-primary/20">
            <Activity className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Log <span className="text-primary">Vitals</span></h1>
            <p className="text-text-secondary text-sm">Record your daily health metrics.</p>
          </div>
        </div>
      </header>

      <form action={submitVitals} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <VitalInput icon={<Activity />} label="Systolic BP" name="blood_pressure_systolic" unit="mmHg" placeholder="120" />
          <VitalInput icon={<Activity />} label="Diastolic BP" name="blood_pressure_diastolic" unit="mmHg" placeholder="80" />
          <VitalInput icon={<Heart />} label="Heart Rate" name="heart_rate" unit="BPM" placeholder="72" />
          <VitalInput icon={<Droplets />} label="Blood Glucose" name="blood_glucose" unit="mg/dL" placeholder="100" step="0.1" />
          <VitalInput icon={<Wind />} label="SpO2" name="spo2" unit="%" placeholder="98" />
          <VitalInput icon={<Thermometer />} label="Temperature" name="temperature_c" unit="°C" placeholder="36.5" step="0.1" />
          <VitalInput icon={<Weight />} label="Weight" name="weight_kg" unit="kg" placeholder="70" step="0.1" />
        </div>

        <div className="card p-6 bg-white">
          <label className="label">Notes & Symptoms</label>
          <textarea name="notes" className="input-field min-h-[100px] resize-none" placeholder="How are you feeling today?" />
        </div>

        <button type="submit" className="btn-primary w-full py-4 flex items-center justify-center gap-2 shadow-lg shadow-primary/20">
          <Save className="w-5 h-5" /> Save Entry
        </button>
      </form>
    </div>
  )
}

function VitalInput({ icon, label, name, unit, ...props }: { icon: React.ReactNode; label: string; name: string; unit: string; [k: string]: any }) {
  return (
    <div className="card p-5 bg-white hover:border-primary/30 transition-all group">
      <label className="label flex items-center gap-2 mb-3">
        <span className="text-text-muted group-hover:text-primary transition-colors">{icon}</span>
        {label}
      </label>
      <div className="relative">
        <input name={name} type="number" className="input-field pr-16 font-bold text-lg" {...props} />
        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-extrabold text-text-muted uppercase tracking-widest">{unit}</span>
      </div>
    </div>
  )
}
