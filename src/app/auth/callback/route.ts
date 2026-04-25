import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      // Get the user and check their role
      const { data: { user } } = await supabase.auth.getUser()

      if (user) {
        // Check if profile exists
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single()

        if (profile?.role === 'patient') {
          return NextResponse.redirect(`${origin}/patient`)
        } else if (profile?.role === 'doctor') {
          return NextResponse.redirect(`${origin}/doctor`)
        }

        // If no profile yet (first Google login), create one as patient by default
        if (!profile) {
          await supabase.from('profiles').upsert({
            id: user.id,
            role: 'patient',
            full_name: user.user_metadata?.full_name || user.user_metadata?.name || '',
            email: user.email,
          })
          return NextResponse.redirect(`${origin}/patient`)
        }
      }

      return NextResponse.redirect(`${origin}/patient`)
    }
  }

  return NextResponse.redirect(`${origin}/login?message=Authentication+failed`)
}
