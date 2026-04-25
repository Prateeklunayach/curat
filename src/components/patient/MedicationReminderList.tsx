'use client'

import { useState, useEffect } from 'react'
import { Bell, Clock, Plus, Trash2, Pill, CheckCircle2 } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { cn } from '@/lib/utils'

export default function MedicationReminderList({ userId }: { userId: string }) {
  const [reminders, setReminders] = useState<any[]>([])
  const [activeMedicines, setActiveMedicines] = useState<string[]>([])
  const [showAdd, setShowAdd] = useState(false)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  const [newReminder, setNewReminder] = useState({
    medicine_name: '',
    dosage: '',
    scheduled_time: '09:00',
    frequency: 'Daily'
  })

  useEffect(() => {
    fetchData()
  }, [userId])

  async function fetchData() {
    setLoading(true)
    // 1. Fetch current active medicines from prescriptions
    const { data: prescriptions } = await supabase
      .from('prescriptions')
      .select('medicines')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(5)
    
    const meds = new Set<string>()
    prescriptions?.forEach(p => {
      p.medicines?.forEach((m: any) => meds.add(m.name || m.medicine))
    })
    setActiveMedicines(Array.from(meds))

    // 2. Fetch existing reminders
    const { data: rems } = await supabase
      .from('medication_reminders')
      .select('*')
      .eq('user_id', userId)
      .order('scheduled_time', { ascending: true })
    
    setReminders(rems || [])
    setLoading(false)
  }

  async function addReminder() {
    if (!newReminder.medicine_name) return

    const { data, error } = await supabase
      .from('medication_reminders')
      .insert([{
        user_id: userId,
        ...newReminder
      }])
      .select()
      .single()

    if (!error && data) {
      setReminders(prev => [...prev, data].sort((a, b) => a.scheduled_time.localeCompare(b.scheduled_time)))
      setShowAdd(false)
      setNewReminder({ medicine_name: '', dosage: '', scheduled_time: '09:00', frequency: 'Daily' })
    }
  }

  async function deleteReminder(id: string) {
    const { error } = await supabase
      .from('medication_reminders')
      .delete()
      .eq('id', id)
    
    if (!error) {
      setReminders(prev => prev.filter(r => r.id !== id))
    }
  }

  async function toggleActive(id: string, current: boolean) {
    const { error } = await supabase
      .from('medication_reminders')
      .update({ is_active: !current })
      .eq('id', id)
    
    if (!error) {
      setReminders(prev => prev.map(r => r.id === id ? { ...r, is_active: !current } : r))
    }
  }

  return (
    <div className="card h-full flex flex-col bg-white overflow-hidden">
      <div className="p-5 border-b border-border flex items-center justify-between bg-surface/30">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-bold tracking-tight">Medication Reminders</h3>
        </div>
        <button 
          onClick={() => setShowAdd(!showAdd)}
          className="p-1.5 rounded-lg bg-primary-light/30 text-primary hover:bg-primary hover:text-white transition-all"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {showAdd && (
          <div className="p-4 bg-primary-light/5 border border-primary/20 rounded-2xl space-y-3 animate-in slide-in-from-top-2 duration-200">
            <div>
              <label className="text-[10px] font-black uppercase text-text-muted tracking-widest pl-1">Medicine</label>
              <select 
                value={newReminder.medicine_name}
                onChange={e => setNewReminder({...newReminder, medicine_name: e.target.value})}
                className="w-full bg-white border border-border rounded-xl px-3 py-2 text-sm mt-1 focus:ring-2 focus:ring-primary/20 outline-none"
              >
                <option value="">Select Medicine</option>
                {activeMedicines.map(m => <option key={m} value={m}>{m}</option>)}
                <option value="Other">Other...</option>
              </select>
              {newReminder.medicine_name === 'Other' && (
                <input 
                  type="text" 
                  placeholder="Enter name"
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 text-sm mt-2 focus:ring-2 focus:ring-primary/20 outline-none"
                  onChange={e => setNewReminder({...newReminder, medicine_name: e.target.value})}
                />
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-black uppercase text-text-muted tracking-widest pl-1">Time</label>
                <input 
                  type="time" 
                  value={newReminder.scheduled_time}
                  onChange={e => setNewReminder({...newReminder, scheduled_time: e.target.value})}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 text-sm mt-1 focus:ring-2 focus:ring-primary/20 outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-text-muted tracking-widest pl-1">Dosage</label>
                <input 
                  type="text" 
                  placeholder="e.g. 1 tab"
                  value={newReminder.dosage}
                  onChange={e => setNewReminder({...newReminder, dosage: e.target.value})}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 text-sm mt-1 focus:ring-2 focus:ring-primary/20 outline-none"
                />
              </div>
            </div>
            <button 
              onClick={addReminder}
              className="w-full btn-primary py-2 text-xs"
            >
              Set Reminder
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1,2].map(i => <div key={i} className="h-16 bg-surface animate-pulse rounded-2xl" />)}
          </div>
        ) : reminders.length > 0 ? (
          reminders.map((r) => (
            <div 
              key={r.id} 
              className={cn(
                "group flex items-center justify-between p-4 rounded-2xl border transition-all",
                r.is_active ? "bg-white border-border hover:shadow-md" : "bg-surface/50 border-transparent opacity-60"
              )}
            >
              <div className="flex items-center gap-4">
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                  r.is_active ? "bg-primary-light/20 text-primary" : "bg-text-muted/10 text-text-muted"
                )}>
                  <Pill className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-bold text-sm tracking-tight">{r.medicine_name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] font-black text-text-muted uppercase tracking-widest">{r.scheduled_time.slice(0, 5)}</span>
                    <span className="w-1 h-1 rounded-full bg-text-muted/30" />
                    <span className="text-[10px] font-bold text-primary">{r.dosage}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={() => toggleActive(r.id, r.is_active)}
                  className="p-2 rounded-lg hover:bg-surface text-text-muted hover:text-primary transition-colors"
                >
                  <CheckCircle2 className={cn("w-4 h-4", r.is_active && "text-teal-500")} />
                </button>
                <button 
                  onClick={() => deleteReminder(r.id)}
                  className="p-2 rounded-lg hover:bg-red-50 text-text-muted hover:text-red-500 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        ) : !showAdd && (
          <div className="py-12 text-center">
            <Bell className="w-8 h-8 text-text-muted/20 mx-auto mb-4" />
            <p className="text-[10px] font-black text-text-muted uppercase tracking-widest leading-relaxed">No reminders set.<br/>Add one to stay on track.</p>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-border bg-surface/30">
        <div className="flex items-center gap-2 text-[10px] text-text-muted leading-tight">
          <Info className="w-3 h-3 shrink-0" />
          <p>Reminders will be sent via in-app notifications at the scheduled time.</p>
        </div>
      </div>
    </div>
  )
}

function Info({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
  )
}
