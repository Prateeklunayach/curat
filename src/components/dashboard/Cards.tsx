import Link from "next/link"
import { cn } from "@/lib/utils"

interface StatsCardProps {
  label: string
  value: string
  icon: React.ReactNode
  color?: string
  sub?: string
  variant?: "default" | "horizontal"
}

export function StatsCard({ 
  label, 
  value, 
  icon, 
  color = "text-primary", 
  sub, 
  variant = "default" 
}: StatsCardProps) {
  if (variant === "horizontal") {
    return (
      <div className="card p-5 flex items-center gap-4 bg-white">
        <div className={cn(
          "w-10 h-10 rounded-2xl bg-surface flex items-center justify-center transition-colors",
          color
        )}>
          {icon}
        </div>
        <div>
          <p className="text-lg font-extrabold">{value}</p>
          <p className="text-xs text-text-muted font-medium">{label}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">{label}</span>
        <div className={cn(
          "w-10 h-10 rounded-2xl flex items-center justify-center transition-colors",
          color.startsWith('bg-') ? color : `bg-surface ${color}`
        )}>
          {icon}
        </div>
      </div>
      <p className="text-3xl font-extrabold tracking-tight">{value}</p>
      {sub && <p className="text-xs text-text-muted mt-1">{sub}</p>}
    </div>
  )
}

interface ActionCardProps {
  title: string
  desc: string
  href: string
  icon: React.ReactNode
  primary?: boolean
}

export function ActionCard({ title, desc, href, icon, primary = false }: ActionCardProps) {
  return (
    <Link 
      href={href} 
      className={cn(
        "card p-6 group hover:shadow-md transition-all block",
        primary ? "border-primary/30 bg-primary-light/20" : "bg-white"
      )}
    >
      <div className={cn(
        "w-11 h-11 rounded-2xl flex items-center justify-center mb-4 transition-colors",
        primary 
          ? "bg-primary text-white shadow-sm shadow-primary/20" 
          : "bg-surface text-text-secondary group-hover:bg-primary-light group-hover:text-primary"
      )}>
        <span className="w-5 h-5">{icon}</span>
      </div>
      <h4 className="font-bold text-sm mb-1">{title}</h4>
      <p className="text-xs text-text-muted leading-relaxed">{desc}</p>
    </Link>
  )
}
