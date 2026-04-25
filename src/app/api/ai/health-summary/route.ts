import { createClient } from '@/utils/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // 1. Fetch recent vitals
    const { data: vitals } = await supabase
      .from('health_vitals')
      .select('*')
      .eq('patient_id', user.id)
      .order('recorded_at', { ascending: false })
      .limit(20)

    if (!vitals || vitals.length < 3) {
      return NextResponse.json({ error: 'Insufficient data for analysis' }, { status: 400 })
    }

    // 2. Prepare data for Qwen
    const vitalsText = vitals.map(v => 
      `Date: ${v.recorded_at}, BP: ${v.blood_pressure_systolic}/${v.blood_pressure_diastolic}, HR: ${v.heart_rate}, Glucose: ${v.blood_glucose}, SpO2: ${v.spo2}`
    ).join('\n')

    // 3. Call Qwen
    const response = await fetch(process.env.QWEN_API_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.QWEN_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'qwen-plus', // Non-VL model for text analysis
        messages: [{
          role: 'user',
          content: `As a clinical AI assistant, analyze these patient vitals and provide a 3-4 sentence optimistic but professional health interpretation. Focus on trends and areas of stability. Do not provide medical advice, only an interpretation of data trends.
          
          Vitals History:
          ${vitalsText}`
        }]
      })
    })

    const data = await response.json()
    const summaryText = data.choices[0].message.content

    // 4. Save to health_summaries
    await supabase.from('health_summaries').upsert({
      patient_id: user.id,
      summary_json: { text: summaryText },
      generated_at: new Date().toISOString()
    }, { onConflict: 'patient_id' })

    return NextResponse.json({ text: summaryText })
  } catch (err: any) {
    console.error('AI Summary Error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
