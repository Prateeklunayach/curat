import { createClient } from '@/utils/supabase/server'

export async function getOrCreateFolder(
  userId: string,
  specialization: string,
  clinic: string
) {
  const supabase = await createClient()

  // Find or create specialization folder
  let { data: specFolder } = await supabase
    .from('folders')
    .select('id')
    .eq('user_id', userId)
    .eq('name', specialization)
    .eq('folder_type', 'specialization')
    .is('parent_id', null)
    .single()

  if (!specFolder) {
    const { data } = await supabase.from('folders').insert({
      user_id: userId,
      name: specialization,
      folder_type: 'specialization'
    }).select().single()
    specFolder = data
  }

  // Find or create clinic folder under specialization
  let { data: clinicFolder } = await supabase
    .from('folders')
    .select('id')
    .eq('user_id', userId)
    .eq('name', clinic)
    .eq('folder_type', 'clinic')
    .eq('parent_id', specFolder!.id)
    .single()

  if (!clinicFolder) {
    const { data } = await supabase.from('folders').insert({
      user_id: userId,
      name: clinic,
      folder_type: 'clinic',
      parent_id: specFolder!.id
    }).select().single()
    clinicFolder = data
  }

  return clinicFolder!.id
}
