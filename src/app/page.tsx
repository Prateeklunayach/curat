import { Heart, Shield, Zap, ArrowRight, Star } from 'lucide-react'
import Link from 'next/link'

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <nav className="px-6 md:px-12 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-primary rounded-full flex items-center justify-center">
            <Heart className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">Curator</span>
        </div>
        <Link href="/login" className="btn-primary text-sm py-2 px-5">Get Started</Link>
      </nav>

      <main className="flex-1 flex flex-col items-center justify-center px-6 text-center py-20">
        <div className="chip chip-active mb-8 text-xs">
          <Star className="w-3 h-3" /> Trusted by 10,000+ patients
        </div>
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight max-w-2xl leading-[1.08] mb-6">
          Your health records,<br/><span className="text-primary">finally clear.</span>
        </h1>
        <p className="text-lg text-text-secondary max-w-lg leading-relaxed mb-10">
          Curator organizes your prescriptions, tracks vitals, and connects you with verified doctors — all in one place.
        </p>
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <Link href="/login" className="btn-primary py-3.5 px-10 flex items-center gap-2 text-base shadow-md shadow-primary/20">
            Start Free <ArrowRight className="w-4 h-4" />
          </Link>
          <Link href="#features" className="btn-outline py-3.5 px-10 text-base">Learn More</Link>
        </div>
      </main>

      <section id="features" className="px-6 md:px-12 py-20 bg-surface">
        <div className="max-w-5xl mx-auto">
          <p className="text-primary font-semibold text-sm uppercase tracking-wider text-center mb-3">Features</p>
          <h2 className="text-3xl font-extrabold tracking-tight text-center mb-12">Built for real patients.</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FeatureCard icon={<Shield />} title="Secure Vault" desc="Records encrypted, accessible only by you. Share specific documents with doctors." />
            <FeatureCard icon={<Zap />} title="AI Analysis" desc="Upload a prescription — AI extracts doctor, medicines, diagnosis automatically." />
            <FeatureCard icon={<Heart />} title="Health Tracking" desc="Log BP, heart rate and more. See trends over time with simple charts." />
          </div>
        </div>
      </section>

      <footer className="px-6 py-8 text-center text-xs text-text-muted bg-white border-t border-border/50">
        © 2026 Curator Medical. All rights reserved.
      </footer>
    </div>
  )
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="card p-7 hover:shadow-md transition-shadow">
      <div className="w-12 h-12 rounded-2xl bg-primary-light flex items-center justify-center text-primary mb-5">{icon}</div>
      <h3 className="font-bold text-lg mb-2">{title}</h3>
      <p className="text-sm text-text-secondary leading-relaxed">{desc}</p>
    </div>
  )
}
