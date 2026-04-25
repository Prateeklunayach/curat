import Link from "next/link"
import { cn } from "@/lib/utils"

interface SideLinkProps {
  icon: React.ReactNode
  label: string
  href: string
  active?: boolean
  count?: number
}

export function SideLink({ icon, label, href, active = false, count }: SideLinkProps) {
  return (
    <Link 
      href={href} 
      className={cn(
        "flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all",
        active 
          ? "bg-primary text-white shadow-sm shadow-primary/20" 
          : "text-text-secondary hover:bg-surface hover:text-text-primary"
      )}
    >
      <div className="flex items-center gap-3">
        <span className="w-4 h-4">{icon}</span>
        {label}
      </div>
      {(count || 0) > 0 && (
        <span className={cn(
          "text-[10px] font-bold px-1.5 py-0.5 rounded",
          active ? "bg-white text-primary" : "bg-primary-light text-primary-dark"
        )}>
          {count}
        </span>
      )}
    </Link>
  )
}

interface MobileTabProps {
  icon: React.ReactNode
  label: string
  href?: string
  active?: boolean
  highlight?: boolean
}

export function MobileTab({ icon, label, href = "#", active = false, highlight = false }: MobileTabProps) {
  return (
    <Link 
      href={href} 
      className={cn(
        "flex flex-col items-center gap-0.5 px-2 py-1",
        active ? "text-primary" : "text-text-muted"
      )}
    >
      {highlight ? (
        <div className="w-11 h-11 -mt-5 rounded-full bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/30">
          {icon}
        </div>
      ) : (
        icon
      )}
      <span className="text-[10px] font-semibold">{label}</span>
    </Link>
  )
}
