'use client'

import { useState, useMemo } from 'react'
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement,
  Title, Tooltip, Legend, Filler, ChartOptions
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import { Activity, Beaker, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler)

export default function VitalsCharts({ data, labReports = [] }: { data: any[]; labReports?: any[] }) {
  const [activeTab, setActiveTab] = useState<'vitals' | 'labs'>('vitals')
  const [selectedBiomarker, setSelectedBiomarker] = useState<string | null>(null)

  // Vitals Logic
  const vitalsSorted = useMemo(() => 
    [...data].sort((a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime())
  , [data])
  
  const vitalsLabels = vitalsSorted.map(d => new Date(d.recorded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }))

  // Lab Logic
  const biomarkersMap = useMemo(() => {
    const map: Record<string, { date: string; value: number; unit: string }[]> = {}
    
    // Sort lab reports by date
    const sortedLabs = [...labReports].sort((a, b) => new Date(a.report_date).getTime() - new Date(b.report_date).getTime())
    
    sortedLabs.forEach(report => {
      const biomarkers = report.biomarkers || []
      biomarkers.forEach((bm: any) => {
        if (!map[bm.name]) map[bm.name] = []
        map[bm.name].push({
          date: new Date(report.report_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          value: parseFloat(bm.value),
          unit: bm.unit
        })
      })
    })
    return map
  }, [labReports])

  const availableBiomarkers = Object.keys(biomarkersMap)
  
  // Default selection for labs
  if (activeTab === 'labs' && !selectedBiomarker && availableBiomarkers.length > 0) {
    setSelectedBiomarker(availableBiomarkers[0])
  }

  const opts: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { 
        position: 'top', 
        align: 'end',
        labels: { 
          color: '#6b7280', 
          font: { family: 'Inter', size: 10, weight: 600 },
          boxWidth: 8,
          boxHeight: 8,
          usePointStyle: true,
          padding: 15
        } 
      },
      tooltip: { 
        backgroundColor: '#ffffff', 
        titleColor: '#111827', 
        bodyColor: '#4b5563', 
        borderColor: 'rgba(13,148,136,0.1)', 
        borderWidth: 1, 
        padding: 12, 
        cornerRadius: 16,
        displayColors: true,
        usePointStyle: true,
        titleFont: { weight: 'bold' }
      }
    },
    scales: {
      y: { 
        grid: { color: 'rgba(229,231,235,0.4)', drawTicks: false }, 
        border: { display: false },
        ticks: { color: '#9ca3af', font: { size: 10, weight: 600 }, padding: 10 } 
      },
      x: { 
        grid: { display: false }, 
        border: { display: false },
        ticks: { color: '#9ca3af', font: { size: 10, weight: 600 }, padding: 10 } 
      }
    }
  }

  const bpData = {
    labels: vitalsLabels,
    datasets: [
      { label: 'Systolic', data: vitalsSorted.map(d => d.blood_pressure_systolic), borderColor: '#0d9488', backgroundColor: 'rgba(13,148,136,0.06)', tension: 0.4, fill: true, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 4 },
      { label: 'Diastolic', data: vitalsSorted.map(d => d.blood_pressure_diastolic), borderColor: '#a7f3d0', backgroundColor: 'rgba(167,243,208,0.03)', tension: 0.4, fill: true, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 4 }
    ]
  }

  const hrData = {
    labels: vitalsLabels,
    datasets: [{ label: 'Heart Rate', data: vitalsSorted.map(d => d.heart_rate), borderColor: '#0d9488', backgroundColor: 'rgba(13,148,136,0.08)', tension: 0.4, fill: true, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 4 }]
  }

  const labData = selectedBiomarker ? {
    labels: biomarkersMap[selectedBiomarker].map(b => b.date),
    datasets: [{ 
      label: `${selectedBiomarker} (${biomarkersMap[selectedBiomarker][0]?.unit || ''})`, 
      data: biomarkersMap[selectedBiomarker].map(b => b.value), 
      borderColor: '#0d9488', 
      backgroundColor: 'rgba(13,148,136,0.08)', 
      tension: 0.4, 
      fill: true, 
      borderWidth: 2.5, 
      pointRadius: 4, 
      pointHoverRadius: 6 
    }]
  } : null

  return (
    <div className="space-y-6">
      {/* Tab Switcher */}
      <div className="flex items-center gap-1 p-1 bg-surface border border-border rounded-xl w-fit">
        <button 
          onClick={() => setActiveTab('vitals')}
          className={cn(
            "flex items-center gap-2 px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all",
            activeTab === 'vitals' ? "bg-white text-primary shadow-sm" : "text-text-muted hover:text-text-primary"
          )}
        >
          <Activity className="w-3 h-3" /> Vitals
        </button>
        <button 
          onClick={() => setActiveTab('labs')}
          className={cn(
            "flex items-center gap-2 px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all",
            activeTab === 'labs' ? "bg-white text-primary shadow-sm" : "text-text-muted hover:text-text-primary"
          )}
        >
          <Beaker className="w-3 h-3" /> Lab Trends
        </button>
      </div>

      {activeTab === 'vitals' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in duration-500">
          <div className="card p-6 h-[340px] flex flex-col bg-white">
            <h4 className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em] mb-6">Blood Pressure Overview</h4>
            <div className="flex-1 relative"><Line options={opts} data={bpData} /></div>
          </div>
          <div className="card p-6 h-[340px] flex flex-col bg-white">
            <h4 className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em] mb-6">Heart Rate Trends</h4>
            <div className="flex-1 relative"><Line options={opts} data={hrData} /></div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in duration-500">
          <div className="lg:col-span-4 space-y-2">
            <h4 className="text-[10px] font-black text-text-muted uppercase tracking-widest mb-4">Select Marker</h4>
            <div className="space-y-2">
              {availableBiomarkers.length > 0 ? availableBiomarkers.map(bm => (
                <button
                  key={bm}
                  onClick={() => setSelectedBiomarker(bm)}
                  className={cn(
                    "w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between",
                    selectedBiomarker === bm ? "bg-primary-light/10 border-primary text-primary font-bold shadow-sm" : "bg-white border-border hover:border-primary/20"
                  )}
                >
                  <span className="text-xs">{bm}</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              )) : (
                <p className="text-xs text-text-muted italic">No biomarker data found in lab reports.</p>
              )}
            </div>
          </div>
          <div className="lg:col-span-8 card p-6 h-[400px] flex flex-col bg-white shadow-xl shadow-primary/5">
            <h4 className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em] mb-6">
              {selectedBiomarker ? `${selectedBiomarker} Analytics` : 'Historical Tracking'}
            </h4>
            <div className="flex-1 relative">
              {labData ? <Line options={opts} data={labData} /> : (
                <div className="h-full flex items-center justify-center text-text-muted/30 italic text-sm">
                  Insufficient data points for trend analysis.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
