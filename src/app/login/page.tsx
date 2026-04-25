import { login, signup, signInWithGoogle } from './actions'
import { User, Mail, Lock, Heart } from 'lucide-react'

type Props = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }

export default async function LoginPage(props: Props) {
  const searchParams = await props.searchParams
  const message = typeof searchParams.message === 'string' ? searchParams.message : null

  return (
    <div className="min-h-screen flex">
      {/* Left Branding */}
      <div className="hidden lg:flex lg:w-[45%] bg-primary relative overflow-hidden flex-col justify-between p-12">
        <div className="absolute inset-0 opacity-10" style={{backgroundImage:'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',backgroundSize:'32px 32px'}} />
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center"><Heart className="w-5 h-5 text-white" /></div>
          <span className="text-xl font-bold text-white">Curator</span>
        </div>
        <div className="relative z-10 space-y-5">
          <h2 className="text-5xl font-extrabold text-white leading-[1.1]">Your health,<br/>organized.</h2>
          <p className="text-white/75 text-lg max-w-md leading-relaxed">Prescriptions, lab reports, and clinical history — all in one secure, beautiful place.</p>
          <div className="flex gap-8 pt-4">
            <div><p className="text-2xl font-bold text-white">10k+</p><p className="text-xs text-white/50">Patients</p></div>
            <div className="w-px bg-white/20" />
            <div><p className="text-2xl font-bold text-white">500+</p><p className="text-xs text-white/50">Doctors</p></div>
            <div className="w-px bg-white/20" />
            <div><p className="text-2xl font-bold text-white">99.9%</p><p className="text-xs text-white/50">Uptime</p></div>
          </div>
        </div>
        <p className="relative z-10 text-white/30 text-xs">© 2026 Curator Medical</p>
      </div>

      {/* Right Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 bg-white">
        <div className="w-full max-w-[400px] space-y-7">
          <div className="lg:hidden flex items-center gap-2.5 mb-2">
            <div className="w-9 h-9 bg-primary rounded-full flex items-center justify-center"><Heart className="w-4 h-4 text-white" /></div>
            <span className="text-lg font-bold">Curator</span>
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight mb-1.5">Welcome back</h1>
            <p className="text-text-secondary text-sm">Sign in or create your account.</p>
          </div>

          <form>
            <button formAction={signInWithGoogle}
              className="w-full flex items-center justify-center gap-3 bg-white text-text-primary font-semibold py-3 px-6 rounded-2xl hover:bg-gray-50 transition-all text-sm border border-border shadow-sm">
              <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Continue with Google
            </button>
          </form>

          <div className="flex items-center gap-4">
            <div className="flex-1 h-px bg-border" /><span className="text-xs text-text-muted">or</span><div className="flex-1 h-px bg-border" />
          </div>

          <form className="space-y-3.5">
            <div>
              <label htmlFor="full_name" className="label">Full Name</label>
              <div className="relative"><User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" /><input id="full_name" name="full_name" type="text" placeholder="John Doe" className="input-field pl-11" /></div>
              <p className="text-[11px] text-text-muted mt-1 ml-1">New accounts only</p>
            </div>
            <div><label htmlFor="role" className="label">Type</label><select name="role" id="role" className="input-field"><option value="patient">Patient</option><option value="doctor">Doctor</option></select></div>
            <div><label htmlFor="email" className="label">Email</label><div className="relative"><Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" /><input id="email" name="email" type="email" placeholder="you@example.com" required className="input-field pl-11" /></div></div>
            <div><label htmlFor="password" className="label">Password</label><div className="relative"><Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" /><input id="password" name="password" type="password" placeholder="••••••••" required className="input-field pl-11" /></div></div>
            {message && <div className="bg-red-50 border border-red-200 text-red-600 text-sm p-3 rounded-2xl">{message}</div>}
            <div className="flex gap-3 pt-1">
              <button formAction={login} className="btn-primary flex-1">Sign In</button>
              <button formAction={signup} className="btn-outline flex-1">Register</button>
            </div>
          </form>
          <p className="text-center text-[11px] text-text-muted">By continuing you agree to our <span className="text-primary">Terms</span> & <span className="text-primary">Privacy</span>.</p>
        </div>
      </div>
    </div>
  )
}
