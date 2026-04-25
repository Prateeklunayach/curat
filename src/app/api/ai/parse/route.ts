import { createClient } from '@/utils/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { file_url, type } = await req.json()

    // Fetch file from signed URL
    const fileRes = await fetch(file_url)
    const fileBuffer = await fileRes.arrayBuffer()
    const base64 = Buffer.from(fileBuffer).toString('base64')

    // Call Qwen3-VL
    const prompt = type === 'prescription'
      ? PRESCRIPTION_PROMPT : LAB_REPORT_PROMPT

    const response = await fetch(process.env.QWEN_API_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.QWEN_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'qwen-vl-plus',
        messages: [{
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64}` } },
            { type: 'text', text: prompt }
          ]
        }]
      })
    })

    const data = await response.json()
    if (!data.choices || data.choices.length === 0) {
      console.error("Qwen API returned invalid data:", data)
      return NextResponse.json({ error: "Failed to parse document from AI" }, { status: 500 })
    }
    
    const content = data.choices[0].message.content
    const cleanedContent = content.replace(/```json\n?|\n?```/g, '').trim()
    const extracted = JSON.parse(cleanedContent)

    return NextResponse.json(extracted)
  } catch (err: any) {
    console.error("API Error: ", err)
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 })
  }
}

const PRESCRIPTION_PROMPT = `Extract and return ONLY valid JSON without Markdown blocks:
{
  "doctor_name": string | null,
  "clinic_name": string | null,
  "specialization": string | null,
  "prescription_date": "YYYY-MM-DD" | null,
  "diagnosis": string | null,
  "medicines": [{"name": string, "dose": string, "frequency": string, "duration": string}],
  "confidence": number
}`

const LAB_REPORT_PROMPT = `Extract and return ONLY valid JSON without Markdown blocks:
{
  "test_name": string,
  "lab_name": string,
  "report_date": "YYYY-MM-DD",
  "biomarkers": [{"name": string, "value": number, "unit": string, "normal_min": number, "normal_max": number}],
  "is_critical": boolean,
  "confidence": number
}`
