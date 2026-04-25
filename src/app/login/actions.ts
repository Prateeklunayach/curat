'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

export async function login(formData: FormData) {
  const supabase = await createClient()

  const data = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  }

  const { data: authData, error } = await supabase.auth.signInWithPassword(data)

  if (error) {
    redirect('/login?message=' + encodeURIComponent(error.message))
  }

  // Check user role and redirect
  const { data: profile } = await supabase
    .from('profiles').select('role').eq('id', authData.user.id).single()

  if (profile?.role === 'patient') {
    revalidatePath('/', 'layout')
    redirect('/patient')
  } else if (profile?.role === 'doctor') {
    revalidatePath('/', 'layout')
    redirect('/doctor')
  }

  revalidatePath('/', 'layout')
  redirect('/dashboard') // fallback
}

export async function signup(formData: FormData) {
  const supabase = await createClient()

  const data = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
    options: {
      data: {
        role: formData.get('role') as string || 'patient',
        full_name: formData.get('full_name') as string || ''
      }
    }
  }

  const { data: authData, error } = await supabase.auth.signUp(data)

  if (error) {
    redirect('/login?message=' + encodeURIComponent(error.message))
  }

  const role = data.options.data.role
  if (role === 'patient') {
    revalidatePath('/', 'layout')
    redirect('/patient')
  } else if (role === 'doctor') {
    revalidatePath('/', 'layout')
    redirect('/doctor')
  }

  revalidatePath('/', 'layout')
  redirect('/dashboard') // fallback
}

export async function signInWithGoogle() {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/auth/callback`,
    },
  })

  if (error) {
    throw new Error(error.message)
  }

  if (data.url) {
    redirect(data.url)
  }
}
