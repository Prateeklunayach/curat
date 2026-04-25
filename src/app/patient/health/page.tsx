import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

import dynamic from 'next/dynamic'
import { Activity, Plus, Sparkles, ArrowLeft, TrendingUp, Loader2 } from 'lucide-react'
import Link from 'next/link'

const VitalsCharts = dynamic(() => import('@/components/patient/VitalsCharts'), {
  loading: () => (
    <div className="card p-12 flex flex-col items-center justify-center gap-3 bg-white min-h-[340px]">
      <Loader2 className="w-8 h-8 text-primary animate-spin" />
      <p className="text-xs font-bold text-text-muted uppercase tracking-widest">Loading Analytics...</p>
    </div>
  )
})

export default async function HealthDashboard() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: vitals } = await supabase.from('health_vitals').select('*').eq('patient_id', user.id).order('recorded_at', { ascending: false }).limit(30)
  const { data: summary } = await supabase.from('health_summaries').select('*').eq('patient_id', user.id).single()
  const { data: labReports } = await supabase.from('lab_reports').select('id, test_name, report_date, biomarkers').eq('user_id', user.id).order('report_date', { ascending: false }).limit(30)

  return (
    <div className="min-h-screen bg-surface p-5 md:p-10 max-w-6xl mx-auto">
      <Link href="/patient" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-primary transition-colors mb-6">
        <ArrowLeft className="w-4 h-4" /> Back
      </Link>

      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight mb-1">Health <span className="text-primary">Dashboard</span></h1>
          <p className="text-text-secondary text-sm">Track vitals and get AI-powered insights.</p>
        </div>
        <Link href="/patient/health/new" className="btn-primary flex items-center gap-2 py-3 shadow-md shadow-primary/20">
          <Plus className="w-4 h-4" /> Log Vitals
        </Link>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          {(!vitals || vitals.length === 0) ? (
            <div className="card p-16 text-center">
              <div className="w-16 h-16 bg-surface rounded-full flex items-center justify-center mx-auto mb-4">
                <Activity className="w-8 h-8 text-text-muted/30" />
              </div>
              <h3 className="text-lg font-bold mb-2">No data yet</h3>
              <p className="text-sm text-text-muted mb-6 max-w-sm mx-auto">Start logging your vitals to see trends and health insights.</p>
              <Link href="/patient/health/new" className="btn-primary">Log First Entry</Link>
            </div>
          ) : (
            <>
              <VitalsCharts data={vitals} labReports={labReports || []} />
              <div className="card overflow-hidden">
                <div className="p-5 border-b border-border flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  <h3 className="font-bold text-sm">Recent Entries</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs text-text-muted uppercase tracking-wider">
                        <th className="p-4 text-left font-semibold">Date</th>
                        <th className="p-4 text-center font-semibold">BP</th>
                        <th className="p-4 text-center font-semibold">HR</th>
                        <th className="p-4 text-center font-semibold">SpO2</th>
                        <th className="p-4 text-right font-semibold">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {vitals.slice(0, 5).map(v => (
                        <tr key={v.id} className="hover:bg-surface/50 transition-colors">
                          <td className="p-4"><p className="font-medium">{new Date(v.recorded_at).toLocaleDateString()}</p><p className="text-[11px] text-text-muted">{new Date(v.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p></td>
                          <td className="p-4 text-center font-bold">{v.blood_pressure_systolic}/{v.blood_pressure_diastolic}</td>
                          <td className="p-4 text-center font-bold text-amber-600">{v.heart_rate}</td>
                          <td className="p-4 text-center font-bold text-primary">{v.spo2}%</td>
                          <td className="p-4 text-right text-text-muted text-xs truncate max-w-[120px]">{v.notes || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="card p-6 border-primary/20">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-4 h-4 text-primary" />
              <h3 className="font-bold text-sm">AI Health Summary</h3>
            </div>
            {summary ? (
              <div><p className="text-sm text-text-secondary leading-relaxed">{summary.summary_json.text}</p><p className="text-[11px] text-text-muted mt-4">Updated {new Date(summary.generated_at).toLocaleDateString()}</p></div>
            ) : (
              <p className="text-sm text-text-muted italic leading-relaxed">Log at least 3 days of vitals to generate your AI health summary.</p>
            )}
          </div>
          <div className="card p-5 bg-amber-50/50 border-amber-100">
            <p className="text-xs text-amber-700 leading-relaxed"><strong>Note:</strong> Health trends are informational only. For severe symptoms, contact your doctor.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
