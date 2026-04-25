import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { LayoutDashboard, FileText, Calendar, Heart, LogOut, Plus, Activity, Users, Search, Sparkles } from 'lucide-react'
import Link from 'next/link'
import QueueTracker from '@/components/patient/QueueTracker'
import { SideLink, MobileTab } from '@/components/dashboard/Navigation'
import { StatsCard, ActionCard } from '@/components/dashboard/Cards'
import NotificationBell from '@/components/dashboard/NotificationBell'
import MedicationReminderList from '@/components/patient/MedicationReminderList'
import ReviewTrigger from '@/components/patient/ReviewTrigger'

export default async function PatientDashboard() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()
  if (profile?.role !== 'patient') redirect('/login')

  const { data: prescriptions } = await supabase.from('prescriptions').select('id').eq('user_id', user.id)
  const { data: appointments } = await supabase.from('appointments').select('id, doctor_id').eq('patient_id', user.id).eq('status', 'booked')

  // Find if patient is in any active queue
  const { data: activeQueueEntry } = await supabase
    .from('opd_queue')
    .select('*, session:opd_sessions(doctor_id)')
    .eq('patient_id', user.id)
    .neq('status', 'completed')
    .limit(1)
    .single()

  const activeDoctorId = activeQueueEntry?.session?.doctor_id || appointments?.[0]?.doctor_id

  const signOut = async () => {
    'use server'
    const supabase = await createClient()
    await supabase.auth.signOut()
    revalidatePath('/', 'layout')
    redirect('/login')
  }

  const firstName = profile?.full_name?.split(' ')[0] || user.email?.split('@')[0] || 'there'

  return (
    <div className="flex min-h-screen bg-surface">
      <ReviewTrigger />
      {/* Sidebar */}
      <aside className="w-[260px] bg-white border-r border-border hidden md:flex flex-col p-6 gap-10">
        <Link href="/patient" className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-primary rounded-full flex items-center justify-center">
            <Heart className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">Curator</span>
        </Link>

        <nav className="flex-1 space-y-1">
          <SideLink icon={<LayoutDashboard />} label="Overview" href="/patient" active />
          <SideLink icon={<FileText />} label="Records" href="/patient/records" />
          <SideLink icon={<Activity />} label="Health" href="/patient/health" />
          <SideLink icon={<Users />} label="Doctors" href="/patient/doctors" />
          <SideLink icon={<Calendar />} label="Appointments" href="#" />
        </nav>

        <form action={signOut}>
          <button className="flex items-center gap-3 text-text-muted hover:text-red-500 transition-colors w-full px-3 py-2.5 rounded-xl hover:bg-red-50 text-sm font-medium">
            <LogOut className="w-4 h-4" /> Log Out
          </button>
        </form>
      </aside>

      <main className="flex-1 flex flex-col">
        {/* Top Bar */}
        <header className="h-[70px] border-b border-border px-6 md:px-8 flex items-center justify-between bg-white sticky top-0 z-20">
          <div className="relative w-80 hidden sm:block">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <input type="text" placeholder="Search records, doctors..." className="w-full bg-surface border-none rounded-full pl-10 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary-light" />
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold">{profile?.full_name || firstName}</p>
              <p className="text-[11px] text-primary font-semibold uppercase tracking-wider">Patient</p>
            </div>
            <NotificationBell userId={user.id} />
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-bold text-sm">
              {firstName[0]?.toUpperCase()}
            </div>
          </div>
        </header>

        <div className="p-6 md:p-8 space-y-8 flex-1">
          {/* Greeting */}
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">Good {getGreeting()}, {firstName} 👋</h2>
            <p className="text-text-secondary text-sm mt-1">Here's your health overview.</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <StatsCard label="Total Records" value={String(prescriptions?.length || 0)} color="bg-primary-light text-primary" icon={<FileText className="w-5 h-5" />} />
            <StatsCard label="Appointments" value={String(appointments?.length || 0)} color="bg-amber-50 text-amber-600" icon={<Calendar className="w-5 h-5" />} />
            <StatsCard label="Health Score" value="—" color="bg-teal-50 text-teal-600" icon={<Activity className="w-5 h-5" />} sub="Log vitals to see" />
          </div>

          {/* Quick Actions and Reminders */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-6">
              <h3 className="text-lg font-bold mb-4">Quick Actions</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <ActionCard title="Upload Records" desc="Scan a prescription or lab report for AI filing." href="/patient/records" icon={<Plus />} primary />
                <ActionCard title="Log Vitals" desc="Track BP, heart rate, glucose and more." href="/patient/health/new" icon={<Activity />} />
                <ActionCard title="Find a Doctor" desc="Browse specialists and book appointments." href="/patient/doctors" icon={<Users />} />
              </div>
              
              {/* Active Queue Tracker - if any */}
              {activeQueueEntry && (
                <div className="mt-8">
                  <h3 className="text-lg font-bold mb-4">Live Session</h3>
                  <QueueTracker doctorId={activeQueueEntry.session.doctor_id} />
                </div>
              )}
            </div>
            
            <div className="lg:col-span-5 h-[400px]">
              <MedicationReminderList userId={user.id} />
            </div>
          </div>
        </div>

        {/* Mobile Bottom Nav */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-border flex justify-around py-2 z-30">
          <MobileTab icon={<LayoutDashboard className="w-5 h-5" />} label="Home" active />
          <MobileTab icon={<Activity className="w-5 h-5" />} label="Health" href="/patient/health" />
          <MobileTab icon={<FileText className="w-5 h-5" />} label="Scan" href="/patient/records" highlight />
          <MobileTab icon={<Heart className="w-5 h-5" />} label="Vitals" href="/patient/health/new" />
          <MobileTab icon={<Users className="w-5 h-5" />} label="More" href="/patient/doctors" />
        </nav>
      </main>
    </div>
  )
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}
