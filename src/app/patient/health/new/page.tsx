import VitalsForm from '@/components/patient/VitalsForm'
import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'

export default async function NewVitalsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  return (
    <div className="min-h-screen bg-dark-bg">
      <VitalsForm />
    </div>
  )
}
