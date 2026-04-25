import { submitDoctorOnboarding } from './actions'
import { Heart, User, Calendar, Phone, GraduationCap, Briefcase, Building2, MapPin, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

type Props = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }

export default async function DoctorOnboardingPage(props: Props) {
  const searchParams = await props.searchParams
  const error = typeof searchParams.error === 'string' ? searchParams.error : null

  return (
    <div className="min-h-screen bg-surface p-5 md:p-10 max-w-3xl mx-auto">
      <Link href="/doctor" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-primary transition-colors mb-8 font-medium">
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </Link>

      <header className="mb-10">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-11 h-11 bg-primary rounded-2xl flex items-center justify-center shadow-lg shadow-primary/20">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Doctor Onboarding</h1>
            <p className="text-text-secondary text-sm">Join the Curator clinical network.</p>
          </div>
        </div>
      </header>

      {error && (
        <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-2xl mb-8 text-sm font-medium flex items-center gap-3">
          <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
          {error}
        </div>
      )}

      <form action={submitDoctorOnboarding} className="space-y-8 pb-12">
        <Section title="Personal Details">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Field icon={<User />} label="Full Name" name="full_name" placeholder="Dr. Jane Doe" required />
            <Field icon={<Calendar />} label="Date of Birth" name="dob" type="date" />
            <div>
              <label className="label">Gender</label>
              <select name="gender" className="input-field">
                <option value="">Select Gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <Field icon={<Phone />} label="Phone" name="phone" placeholder="+91 12345 67890" required />
          </div>
        </Section>

        <Section title="Professional Credentials">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Field icon={<GraduationCap />} label="Specialization" name="specialization" placeholder="Cardiology" required />
            <Field icon={<GraduationCap />} label="Qualifications" name="qualifications" placeholder="MBBS, MD" required />
            <Field icon={<Briefcase />} label="Experience (Years)" name="experience_years" type="number" placeholder="10" required />
            <Field label="Registration No." name="registration_number" placeholder="MC-12345" required />
            <Field label="Council Name" name="council_name" placeholder="Medical Council of India" required />
            <Field icon={<Calendar />} label="Registration Year" name="registration_year" type="number" placeholder="2012" required />
          </div>
        </Section>

        <Section title="Practice Details">
          <div className="space-y-5">
            <Field icon={<Building2 />} label="Clinic / Hospital Name" name="clinic_name" placeholder="City Heart Center" required />
            <div>
              <label className="label">Clinic Address</label>
              <div className="relative">
                <MapPin className="absolute left-4 top-4 w-4 h-4 text-text-muted" />
                <textarea name="clinic_address" className="input-field min-h-[100px] resize-none pl-11" placeholder="Enter full address of your primary clinic"></textarea>
              </div>
            </div>
          </div>
        </Section>

        <div className="flex justify-end pt-4">
          <button type="submit" className="btn-primary py-4 px-12 shadow-lg shadow-primary/20">
            Submit for Verification
          </button>
        </div>
      </form>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card bg-white p-7 shadow-sm">
      <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
        <span className="w-1.5 h-5 bg-primary rounded-full" />
        {title}
      </h3>
      {children}
    </div>
  )
}

function Field({ icon, label, name, ...props }: { icon?: React.ReactNode; label: string; name: string; [k: string]: any }) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="relative">
        {icon && <div className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted w-4 h-4">{icon}</div>}
        <input name={name} className={`input-field ${icon ? 'pl-11' : ''}`} {...props} />
      </div>
    </div>
  )
}
