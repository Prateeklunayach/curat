import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

import { revalidatePath } from 'next/cache'
import dynamic from 'next/dynamic'
import AccessManager from '@/components/doctor/AccessManager'

const OpdQueueManager = dynamic(() => import('@/components/doctor/OpdQueueManager'), {
  loading: () => (
    <div className="card p-16 flex flex-col items-center justify-center gap-4 bg-white border-dashed">
      <div className="w-12 h-12 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
      <div className="text-center">
        <p className="text-sm font-bold text-text-primary">Initializing Clinical Terminal</p>
        <p className="text-[10px] text-text-muted uppercase tracking-widest mt-1">Establishing Secure Link...</p>
      </div>
    </div>
  )
})
import VaultRecord from '@/components/doctor/VaultRecord'
import { Stethoscope, LogOut, AlertTriangle, Inbox, ShieldCheck, Activity, Heart, Settings, Users, Search, FileText } from 'lucide-react'
import Link from 'next/link'
import { SideLink } from '@/components/dashboard/Navigation'
import { StatsCard } from '@/components/dashboard/Cards'
import NotificationBell from '@/components/dashboard/NotificationBell'

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function DoctorDashboard(props: Props) {
  const searchParams = await props.searchParams
  const tab = searchParams.tab || 'overview'

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('doctor_profiles').select('*').eq('user_id', user.id).single()
  if (!profile) redirect('/doctor/onboarding')

  const signOut = async () => {
    'use server'
    const supabase = await createClient()
    await supabase.auth.signOut()
    revalidatePath('/', 'layout')
    redirect('/login')
  }

  const { data: pendingRequests } = await supabase
    .from('doctor_prescription_access')
    .select('id, status, prescription:prescriptions(id, clinic_name, prescription_date, diagnosis, medicines)')
    .eq('doctor_id', user.id).eq('status', 'pending')

  const { data: approvedVault } = await supabase
    .from('doctor_prescription_access')
    .select('id, status, prescription:prescriptions(*)')
    .eq('doctor_id', user.id).eq('status', 'approved')

  return (
    <div className="flex min-h-screen bg-surface">
      {/* Sidebar */}
      <aside className="w-[260px] bg-white border-r border-border hidden md:flex flex-col p-6 gap-10">
        <Link href="/doctor" className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-primary rounded-full flex items-center justify-center">
            <Heart className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">Curator</span>
        </Link>

        <nav className="flex-1 space-y-1">
          <SideLink icon={<Activity />} label="Dashboard" href="/doctor?tab=overview" active={tab === 'overview'} />
          <SideLink icon={<Users />} label="OPD Queue" href="/doctor?tab=opd" active={tab === 'opd'} />
          <SideLink icon={<Inbox />} label="Requests" href="#" count={pendingRequests?.length} />
          <SideLink icon={<ShieldCheck />} label="Records Vault" href="#" />
          <SideLink icon={<Settings />} label="Settings" href="#" />
        </nav>

        <form action={signOut}>
          <button className="flex items-center gap-3 text-text-muted hover:text-red-500 transition-colors w-full px-3 py-2.5 rounded-xl hover:bg-red-50 text-sm font-medium">
            <LogOut className="w-4 h-4" /> Log Out
          </button>
        </form>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {/* Top Bar */}
        <header className="h-[70px] border-b border-border px-6 md:px-8 flex items-center justify-between bg-white sticky top-0 z-20">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold tracking-tight">
              {tab === 'opd' ? 'Clinical Queue' : 'Clinical Terminal'}
            </h1>
            {profile.verification_status === 'verified' ? (
              <span className="badge bg-primary-light text-primary-dark">
                <ShieldCheck className="w-3 h-3" /> Verified
              </span>
            ) : (
              <span className="badge bg-amber-50 text-amber-600">
                <AlertTriangle className="w-3 h-3" /> Pending
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold truncate max-w-[150px]">Dr. {profile.full_name}</p>
              <p className="text-[10px] text-primary font-bold uppercase tracking-wider">{profile.specialization}</p>
            </div>
            <NotificationBell userId={user.id} />
            <div className="w-10 h-10 rounded-full bg-primary-light flex items-center justify-center text-primary font-bold text-sm">
              {profile.full_name?.[0]}
            </div>
          </div>
        </header>

        <div className="p-6 md:p-8 space-y-8 flex-1 overflow-y-auto">
          {profile.verification_status !== 'verified' && (
            <div className="card p-5 bg-amber-50 border-amber-100 flex items-start gap-4">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
              </div>
              <div>
                <p className="text-sm font-bold text-amber-900">Verification in Progress</p>
                <p className="text-xs text-amber-700/80 mt-0.5 leading-relaxed">Our clinical team is reviewing your medical council credentials.</p>
              </div>
            </div>
          )}

          {tab === 'overview' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Inbox className="w-4 h-4 text-primary" />
                    <h3 className="font-bold">Patient Access Requests</h3>
                  </div>
                </div>
                <div className="card bg-white overflow-hidden shadow-sm">
                  <AccessManager pendingRequests={pendingRequests || []} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <StatsCard variant="horizontal" label="Active Patients" value="12" icon={<Users />} color="text-teal-600" />
                  <StatsCard variant="horizontal" label="Consultations Today" value="4" icon={<Stethoscope />} color="text-primary" />
                </div>
              </div>
              <div className="lg:col-span-5 space-y-6">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  <h3 className="font-bold">Authorized Vault</h3>
                </div>
                <div className="space-y-3">
                  {(!approvedVault || approvedVault.length === 0) ? (
                    <div className="card p-12 text-center bg-white/50 border-dashed">
                      <Stethoscope className="w-6 h-6 text-text-muted/30 mx-auto mb-4" />
                      <p className="text-sm text-text-muted">No records approved yet.</p>
                    </div>
                  ) : (
                    approvedVault.map((item: any) => (
                      <VaultRecord key={item.id} item={item} />
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto">
              <OpdQueueManager doctorId={user.id} />
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
