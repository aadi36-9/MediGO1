'use client'

import { useEffect, useState } from 'react'
import { getPatient } from '../../lib/api'
import PatientApp, { type PatientProfile } from './PatientApp'
import OnboardingModal from './OnboardingModal'

type IconName =
  | 'arrow'
  | 'calendar'
  | 'check'
  | 'chevron'
  | 'globe'
  | 'heart'
  | 'menu'
  | 'plane'
  | 'plus'
  | 'search'
  | 'shield'
  | 'sparkles'
  | 'star'
  | 'stethoscope'
  | 'users'
  | 'x'

function Icon({
  name,
  className = 'h-5 w-5',
  filled = false,
}: {
  name: IconName
  className?: string
  filled?: boolean
}) {
  const paths: Record<IconName, React.ReactNode> = {
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    calendar: (
      <>
        <path d="M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1Z" />
        <path d="M8 13h3v3H8z" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    globe: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
      </>
    ),
    heart: (
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
    ),
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    plane: (
      <path d="m21 16-8-4V5.5a1.5 1.5 0 0 0-3 0V12l-7 4v2l7-2v4l-2 1v1l3.5-.5L15 22v-1l-2-1v-4l8 2v-2Z" />
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    shield: (
      <>
        <path d="M12 3 5 6v5c0 4.5 2.8 8.5 7 10 4.2-1.5 7-5.5 7-10V6l-7-3Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    sparkles: (
      <path d="m12 3 1.2 3.8L17 8l-3.8 1.2L12 13l-1.2-3.8L7 8l3.8-1.2L12 3Zm6 10 .8 2.2L21 16l-2.2.8L18 19l-.8-2.2L15 16l2.2-.8L18 13ZM6 14l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z" />
    ),
    star: (
      <path d="m12 2.8 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9L6.4 20l1.1-6.2L3 9.4l6.2-.9L12 2.8Z" />
    ),
    stethoscope: (
      <path d="M6 3v6a4 4 0 0 0 8 0V3m-10 0h4m4 0h4m-2 12v1a4 4 0 0 0 8 0v-2m-2 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2" />
      </>
    ),
    x: <path d="M6 6l12 12M18 6 6 18" />,
  }

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill={filled ? 'currentColor' : 'none'}
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  )
}

function CountryOutline({ code }: { code: string }) {
  const paths: Record<string, React.ReactNode> = {
    IN: (
      <path d="M92 7 106 18l18 4 8 15 17 6-7 16 6 12-13 7-4 17-13 11-7 22-12 7-6-17-14-18-7-22-14-13 5-12-9-10 12-8 7-18 14-4 7-13 14 5 12-10 14 5 4 14Z" />
    ),
    TH: (
      <path d="M88 8 105 15l3 17 13 11-10 14-4 21 12 17-2 35-10 5-7-23-12-18-3-23-13-17 8-15-4-14 12-17Z" />
    ),
    TR: (
      <path d="m15 57 23-18 30 3 16-12 33 10 23-6 20 12 25 4-5 18-28 3-16 15-28-3-18 9-23-10-25 5-18-13-9-17Z" />
    ),
    SG: (
      <path d="m40 70 22-19 33-6 26 8 25-5 18 16-12 17-28 8-29-2-19 9-25-9-11-17Zm102 23 12-3 8 6-11 7-9-10Z" />
    ),
  }
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 140"
      className="h-28 w-40 text-white/80 drop-shadow-lg"
    >
      <g fill="currentColor" stroke="rgba(255,255,255,.35)" strokeWidth="2" strokeLinejoin="round">
        {paths[code]}
      </g>
    </svg>
  )
}

const treatments = [
  { icon: 'heart' as IconName, name: 'Cardiology', detail: 'Angioplasty, bypass & valve care' },
  { icon: 'stethoscope' as IconName, name: 'Orthopedics', detail: 'Hip & knee replacement' },
  { icon: 'users' as IconName, name: 'Fertility', detail: 'IVF & reproductive medicine' },
  { icon: 'sparkles' as IconName, name: 'Dentistry', detail: 'Dental implants & oral care' },
  { icon: 'shield' as IconName, name: 'Oncology', detail: 'Cancer diagnosis & treatment' },
  { icon: 'search' as IconName, name: 'Ophthalmology', detail: 'LASIK & cataract surgery' },
  {
    icon: 'sparkles' as IconName,
    name: 'Cosmetic surgery',
    detail: 'Reconstructive & aesthetic care',
  },
  { icon: 'stethoscope' as IconName, name: 'Bariatric surgery', detail: 'Gastric sleeve & bypass' },
  { icon: 'stethoscope' as IconName, name: 'Neurology', detail: 'Nervous system care' },
  { icon: 'stethoscope' as IconName, name: 'Spine surgery', detail: 'Spinal conditions & fusion' },
  { icon: 'sparkles' as IconName, name: 'Dermatology', detail: 'Medical and cosmetic skin care' },
  { icon: 'heart' as IconName, name: 'Wellness', detail: 'Preventive care & health checks' },
  {
    icon: 'shield' as IconName,
    name: 'Stem cell therapy',
    detail: 'Evidence and regulation review required',
  },
]

const additionalDestinations = [
  ['MY', 'Malaysia', 'MYR'],
  ['MX', 'Mexico', 'MXN'],
  ['CR', 'Costa Rica', 'CRC'],
  ['CO', 'Colombia', 'COP'],
  ['JO', 'Jordan', 'JOD'],
  ['KR', 'South Korea', 'KRW'],
  ['US', 'United States', 'USD'],
  ['ES', 'Spain', 'EUR'],
  ['VN', 'Vietnam', 'VND'],
]

const faqs = [
  {
    question: 'What should a medical travel budget include?',
    answer:
      'Consider treatment, flights, accommodation, local transport, meals, companion costs, recovery stays, and follow-up travel. Always obtain a provider-specific written estimate.',
  },
  {
    question: 'What provider checks should I make?',
    answer:
      'Check professional licensing, facility credentials, applicable accreditation, treatment scope, written inclusions and exclusions, and aftercare arrangements.',
  },
  {
    question: 'What should be planned for aftercare?',
    answer:
      'Discuss follow-up appointments, discharge records, complication contacts, and coordination with your local clinician before you travel.',
  },
  {
    question: 'What is a medical tourism facilitator?',
    answer:
      'A facilitator may coordinate communication between you and a provider, and can help arrange travel, accommodation, transport, and related services.',
  },
  {
    question: 'What travel risks should be discussed?',
    answer:
      'Ask the treating clinician whether and when travel is safe after the proposed procedure, and what precautions or assistance you may need.',
  },
]

const destinations = [
  {
    country: 'India',
    region: 'South Asia',
    specialty: 'Cardiology & orthopedics',
    currency: 'INR',
    accent: 'from-[#74614b] to-[#b99c73]',
    code: 'IN',
  },
  {
    country: 'Thailand',
    region: 'Southeast Asia',
    specialty: 'Wellness & cosmetic care',
    currency: 'THB',
    accent: 'from-[#8b6f5b] to-[#c8ab90]',
    code: 'TH',
  },
  {
    country: 'Türkiye',
    region: 'Europe / West Asia',
    specialty: 'Dental & cosmetic care',
    currency: 'TRY',
    accent: 'from-[#665e54] to-[#a99b86]',
    code: 'TR',
  },
  {
    country: 'Singapore',
    region: 'Southeast Asia',
    specialty: 'Complex specialist care',
    currency: 'SGD',
    accent: 'from-[#4f5552] to-[#929a91]',
    code: 'SG',
  },
]

export default function App() {
  const [showPatientApp, setShowPatientApp] = useState(false)
  const [patientProfile, setPatientProfile] = useState<PatientProfile | null>(null)
  const [showOnboarding, setShowOnboarding] = useState(false)

  // Returning patient on this device: reopen their workspace.
  useEffect(() => {
    let alive = true
    const id = typeof localStorage !== 'undefined' ? localStorage.getItem('medigo.currentId') : null
    if (!id) return
    getPatient(id)
      .then((p: any) => {
        if (!alive || p.demo || p.bloodGroup === undefined) return
        setPatientProfile({
          name: p.name,
          email: p.email,
          bloodGroup: p.bloodGroup,
          allergies: p.allergies ?? [],
          conditions: p.conditions ?? [],
          medications: p.medications ?? [],
          healthId: p.id,
        })
        setShowPatientApp(true)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])
  const [mobileOpen, setMobileOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'treatment' | 'destination'>('treatment')
  const [saved, setSaved] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const [openFaq, setOpenFaq] = useState(0)
  const [showAllTreatments, setShowAllTreatments] = useState(false)
  const [selectedTreatment, setSelectedTreatment] = useState<(typeof treatments)[number] | null>(
    null,
  )

  const toggleSaved = (city: string) => {
    setSaved((current) =>
      current.includes(city) ? current.filter((item) => item !== city) : [...current, city],
    )
  }

  const scrollToExplore = () =>
    document.getElementById('explore')?.scrollIntoView({ behavior: 'smooth' })

  if (showPatientApp) {
    return <PatientApp profile={patientProfile} onExit={() => setShowPatientApp(false)} />
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#fbfaf7] text-[#292824]">
      <header className="relative z-30 border-b border-[#e7e1d7] bg-[#fbfaf7]/95 backdrop-blur">
        <div className="mx-auto flex h-[76px] max-w-[1240px] items-center justify-between px-5 lg:px-8">
          <a href="#" className="flex items-center gap-2.5" aria-label="MediGo home">
            <span className="grid h-10 w-10 place-items-center rounded-[11px] bg-[#a47628] text-white shadow-sm">
              <Icon name="plus" className="h-5 w-5" />
            </span>
            <span className="text-[23px] font-semibold tracking-[-0.04em]">MediGo</span>
          </a>
          <nav className="hidden items-center gap-8 text-sm font-medium text-[#5e5a53] md:flex">
            <a className="transition hover:text-[#a47628]" href="#explore">
              Treatments
            </a>
            <a className="transition hover:text-[#a47628]" href="#destinations">
              Destinations
            </a>
            <a className="transition hover:text-[#a47628]" href="#how-it-works">
              How it works
            </a>
            <a className="transition hover:text-[#a47628]" href="/dashboard">
              For hospitals
            </a>
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <button
              onClick={() => setShowOnboarding(true)}
              className="rounded-full px-4 py-2.5 text-sm font-semibold transition hover:bg-[#f0ece4]"
            >
              Sign in
            </button>
            <button
              onClick={scrollToExplore}
              className="rounded-full bg-[#2d2c28] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1f1e1b]"
            >
              Plan my care
            </button>
          </div>
          <button
            className="grid h-10 w-10 place-items-center rounded-full border border-[#e7e1d7] md:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation"
          >
            <Icon name={mobileOpen ? 'x' : 'menu'} />
          </button>
        </div>
        {mobileOpen && (
          <div className="absolute inset-x-0 top-full border-b border-[#e7e1d7] bg-[#fbfaf7] px-5 py-5 shadow-xl md:hidden">
            <nav className="flex flex-col gap-4 font-medium">
              <a href="#explore" onClick={() => setMobileOpen(false)}>
                Treatments
              </a>
              <a href="#destinations" onClick={() => setMobileOpen(false)}>
                Destinations
              </a>
              <a href="#how-it-works" onClick={() => setMobileOpen(false)}>
                How it works
              </a>
              <a href="/dashboard">For hospitals</a>
              <button
                onClick={() => {
                  setShowOnboarding(true)
                  setMobileOpen(false)
                }}
                className="mt-2 rounded-full bg-[#2d2c28] px-5 py-3 text-white"
              >
                Sign in or create account
              </button>
            </nav>
          </div>
        )}
      </header>

      <section className="relative">
        <div className="pointer-events-none absolute -left-36 top-20 h-80 w-80 rounded-full bg-[#eadfc9]/50 blur-3xl" />
        <div className="mx-auto max-w-[1000px] px-5 pb-14 pt-12 lg:px-8 lg:pb-20 lg:pt-20">
          <div className="relative z-10">
            <h1 className="max-w-[760px] font-serif text-[50px] leading-[1.02] tracking-[-0.045em] text-[#292824] sm:text-[64px] lg:text-[76px]">
              World-class care, <span className="italic text-[#a47628]">wherever</span> it takes
              you.
            </h1>
            <p className="mt-6 max-w-[580px] text-lg leading-8 text-[#6b675f]">
              Compare trusted hospitals, understand every cost, and plan your treatment abroad with
              a dedicated care guide by your side.
            </p>

            <div className="mt-9 max-w-[760px] rounded-2xl border border-[#e8e2d8] bg-white p-2 shadow-[0_18px_60px_rgba(65,55,40,0.11)]">
              <div className="flex gap-1 border-b border-[#eeeae3] px-2 pt-1">
                {(['treatment', 'destination'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`relative px-4 py-3 text-sm font-semibold capitalize transition ${
                      activeTab === tab ? 'text-[#9b7028]' : 'text-[#8b867e]'
                    }`}
                  >
                    {tab === 'treatment' ? 'By treatment' : 'By destination'}
                    {activeTab === tab && (
                      <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[#ad7d2b]" />
                    )}
                  </button>
                ))}
              </div>
              <div className="flex flex-col gap-2 p-2 sm:flex-row">
                <label className="flex min-w-0 flex-1 items-center gap-3 rounded-xl bg-[#f6f3ee] px-4 py-3.5">
                  <Icon name="search" className="h-5 w-5 shrink-0 text-[#777168]" />
                  <span className="sr-only">Search care</span>
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    className="min-w-0 flex-1 bg-transparent text-sm font-medium text-[#45423b] outline-none placeholder:text-[#969087]"
                    placeholder={
                      activeTab === 'treatment'
                        ? 'What care are you looking for?'
                        : 'Where would you like to go?'
                    }
                  />
                </label>
                <button
                  onClick={() =>
                    document.getElementById('destinations')?.scrollIntoView({ behavior: 'smooth' })
                  }
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#c69a4b] px-6 py-3.5 text-sm font-bold text-[#2e2c27] transition hover:bg-[#d4aa59]"
                >
                  Explore options <Icon name="arrow" className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#77736c]">
              <span className="mr-1">Popular:</span>
              {['Knee replacement', 'Dental implant', 'IVF treatment'].map((procedure) => (
                <button
                  key={procedure}
                  onClick={() => setQuery(procedure)}
                  className="rounded-full border border-[#ded7cc] bg-white px-3 py-1.5 font-medium transition hover:border-[#c9ad77] hover:text-[#9b7028]"
                >
                  {procedure}
                </button>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#6d6860]">
              {['Written line-item quotes', 'Verification status shown', 'Aftercare planned'].map(
                (item) => (
                  <span key={item} className="flex items-center gap-1.5">
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-[#eee4d2] text-[#9d722b]">
                      <Icon name="check" className="h-3 w-3" />
                    </span>
                    {item}
                  </span>
                ),
              )}
            </div>
          </div>
        </div>
      </section>

      <section id="explore" className="border-y border-[#e8e2d8] bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a47628]">
                Start your search
              </p>
              <h2 className="mt-3 font-serif text-4xl tracking-[-0.03em] text-[#2b2a26] sm:text-5xl">
                Care that fits your life
              </h2>
            </div>
            <button
              onClick={() => setShowAllTreatments((current) => !current)}
              className="flex items-center gap-2 self-start text-sm font-bold text-[#9b7028] sm:self-auto"
            >
              {showAllTreatments ? 'Show fewer treatments' : 'View all treatments'}{' '}
              <Icon
                name="arrow"
                className={`h-4 w-4 transition ${showAllTreatments ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
          <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(showAllTreatments ? treatments : treatments.slice(0, 8)).map((item) => (
              <button
                key={item.name}
                onClick={() => {
                  setQuery(item.name)
                  setSelectedTreatment(item)
                }}
                className="group rounded-2xl border border-[#e7e1d7] bg-[#fdfcf9] p-5 text-left transition hover:-translate-y-1 hover:border-[#c9ad77] hover:bg-[#f7f3eb] hover:shadow-lg"
              >
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#f1e7d6] text-[#a47628] transition group-hover:bg-[#a47628] group-hover:text-white">
                  <Icon name={item.icon} />
                </span>
                <div className="mt-7 flex items-end justify-between gap-3">
                  <div>
                    <h3 className="font-bold">{item.name}</h3>
                    <p className="mt-1 text-xs text-[#77736c]">{item.detail}</p>
                  </div>
                  <Icon name="chevron" className="h-4 w-4 text-[#918a80]" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section id="destinations" className="bg-[#f5f2ec] py-16 lg:py-24">
        <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a47628]">
              Popular destinations
            </p>
            <h2 className="mt-3 font-serif text-4xl tracking-[-0.03em] text-[#2b2a26] sm:text-5xl">
              Exceptional care, worth the journey
            </h2>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {destinations.map((place) => (
              <article
                key={place.code}
                className="group overflow-hidden rounded-3xl border border-[#e6dfd4] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
              >
                <div className={`relative h-44 overflow-hidden bg-gradient-to-br ${place.accent}`}>
                  <div className="absolute -bottom-12 -right-5 h-40 w-40 rounded-full border-[24px] border-white/10" />
                  <div className="absolute left-5 top-5 rounded-full border border-white/30 bg-white/15 px-3 py-1.5 text-xs font-bold tracking-wider text-white backdrop-blur">
                    {place.code}
                  </div>
                  <div className="absolute right-3 top-4">
                    <CountryOutline code={place.code} />
                  </div>
                  <div className="absolute bottom-5 left-5 text-white">
                    <p className="text-sm text-white/75">{place.region}</p>
                    <h3 className="font-serif text-3xl">{place.country}</h3>
                  </div>
                  <button
                    onClick={() => toggleSaved(place.code)}
                    className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white text-[#806024] shadow-md"
                    aria-label={`${saved.includes(place.code) ? 'Remove' : 'Save'} ${place.country}`}
                  >
                    <Icon name="heart" className="h-4 w-4" filled={saved.includes(place.code)} />
                  </button>
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-[#817d75]">Known for</p>
                      <p className="mt-1 text-sm font-bold">{place.specialty}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-[#817d75]">Local currency</p>
                      <p className="mt-1 text-sm font-bold text-[#9b7028]">{place.currency}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setActiveTab('destination')
                      setQuery(place.country)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    className="mt-4 flex w-full items-center justify-between border-t border-[#eee9e0] pt-4 text-left"
                  >
                    <p className="text-xs text-[#77736c]">Pricing verified with each quote</p>
                    <Icon name="arrow" className="h-4 w-4 text-[#9b7028]" />
                  </button>
                </div>
              </article>
            ))}
          </div>
          <div className="mt-8 rounded-2xl border border-[#e1dbd0] bg-white p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="sm:w-44">
                <p className="text-sm font-bold text-[#393731]">More destinations</p>
                <p className="mt-1 text-xs text-[#817d75]">Explore by country</p>
              </div>
              <div className="flex flex-1 flex-wrap gap-2">
                {additionalDestinations.map(([code, country, currency]) => (
                  <button
                    key={code}
                    onClick={() => {
                      setActiveTab('destination')
                      setQuery(country)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    className="rounded-full border border-[#e1dbd0] bg-[#fbfaf7] px-3 py-2 text-xs font-semibold text-[#5f5a52] transition hover:border-[#c9ad77] hover:text-[#9b7028]"
                  >
                    <span className="mr-1.5 text-[#9b7028]">{code}</span>
                    {country} · {currency}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#e7e1d7] bg-white py-16 lg:py-20">
        <div className="mx-auto grid max-w-[1240px] gap-12 px-5 lg:grid-cols-[.85fr_1.15fr] lg:items-center lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a47628]">
              Compare with confidence
            </p>
            <h2 className="mt-3 font-serif text-4xl tracking-[-0.03em] text-[#2b2a26] sm:text-5xl">
              Know what every quote includes.
            </h2>
            <p className="mt-5 max-w-lg leading-7 text-[#706c64]">
              MediGo structures every provider offer into comparable line items, so the clinical
              assumptions, exclusions, duration, and validity date are visible before you decide.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              {[
                'Provider match reasons',
                'Offer validity',
                'Clinical assumptions',
                'Written exclusions',
              ].map((item) => (
                <span
                  key={item}
                  className="flex items-center gap-2 text-sm font-medium text-[#514e48]"
                >
                  <Icon name="check" className="h-4 w-4 text-[#a47628]" />
                  {item}
                </span>
              ))}
            </div>
          </div>
          <div className="rounded-3xl border border-[#ded7cc] bg-[#fbfaf7] p-4 shadow-[0_18px_55px_rgba(55,49,39,0.09)] sm:p-6">
            <div className="flex items-center justify-between border-b border-[#e5ded3] pb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9b7028]">
                  Illustrative offer structure
                </p>
                <h3 className="mt-1.5 text-lg font-bold text-[#302e2a]">
                  Treatment package comparison
                </h3>
              </div>
              <span className="hidden rounded-full bg-[#eee4d2] px-3 py-1.5 text-xs font-semibold text-[#806024] sm:block">
                Awaiting clinical review
              </span>
            </div>
            <div className="divide-y divide-[#e9e3d9]">
              {[
                ['Specialist consultation', 'Consultation', 'Included'],
                ['Procedure and hospital stay', 'Clinical care', 'Included'],
                ['Airport transfer', 'Travel support', 'Optional'],
                ['Flights and companion costs', 'Travel', 'Excluded'],
                ['Post-treatment follow-up', 'Aftercare', 'Included'],
              ].map(([item, category, status]) => (
                <div key={item} className="grid grid-cols-[1fr_auto] items-center gap-4 py-3.5">
                  <div>
                    <p className="text-sm font-semibold text-[#393731]">{item}</p>
                    <p className="mt-0.5 text-xs text-[#817d75]">{category}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      status === 'Included'
                        ? 'bg-[#ece7da] text-[#6f592e]'
                        : status === 'Optional'
                          ? 'bg-[#eeeae3] text-[#6f6a61]'
                          : 'bg-[#f2e7e2] text-[#855a4b]'
                    }`}
                  >
                    {status}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs leading-5 text-[#817d75]">
              Final pricing and clinical suitability must be confirmed in writing by the selected
              provider.
            </p>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="bg-[#2d2c28] py-16 text-white lg:py-24">
        <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr] lg:gap-20">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#d6b36f]">
                A simpler path to care
              </p>
              <h2 className="mt-4 font-serif text-4xl leading-tight tracking-[-0.03em] sm:text-5xl">
                From first question to a safe journey home.
              </h2>
              <p className="mt-5 max-w-md leading-7 text-white/65">
                One care guide coordinates the details so you can focus on what matters most:
                feeling better.
              </p>
              <button
                onClick={scrollToExplore}
                className="mt-8 rounded-full bg-[#cfa657] px-6 py-3.5 text-sm font-bold text-[#2d2c28] transition hover:bg-[#dbb665]"
              >
                Build my care plan
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  step: '01',
                  icon: 'search' as IconName,
                  title: 'Request',
                  text: 'Tell us the procedure, preferred destination, dates, budget, and language.',
                },
                {
                  step: '02',
                  icon: 'calendar' as IconName,
                  title: 'Compare',
                  text: 'Review matched providers, written offers, inclusions, and exclusions.',
                },
                {
                  step: '03',
                  icon: 'plane' as IconName,
                  title: 'Coordinate',
                  text: 'Organize appointments, travel, documents, checklists, and aftercare.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-white/15 bg-white/[0.06] p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#444038] text-[#dec184]">
                      <Icon name={item.icon} />
                    </span>
                    <span className="font-serif text-2xl text-white/25">{item.step}</span>
                  </div>
                  <h3 className="mt-10 text-lg font-bold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-white/60">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="trust" className="bg-[#fbfaf7] py-16 lg:py-20">
        <div className="mx-auto flex max-w-[1240px] flex-col items-center px-5 text-center lg:px-8">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-[#f0e6d3] text-[#9b7028]">
            <Icon name="shield" />
          </span>
          <h2 className="mt-5 max-w-3xl font-serif text-3xl tracking-[-0.03em] text-[#2b2a26] sm:text-4xl">
            Your health deserves more than a search engine.
          </h2>
          <p className="mt-4 max-w-2xl leading-7 text-[#706c64]">
            Review provider verification separately from accreditation, with certificate status,
            validity dates, evidence references, and patient feedback presented clearly.
          </p>
          <div className="mt-10 flex w-full flex-wrap justify-center gap-x-14 gap-y-6 border-y border-[#e7e1d7] py-7">
            {[
              ['JCI · GHA', 'accreditation references'],
              ['Passed', 'provider verification status'],
              ['Itemised', 'inclusions and exclusions'],
              ['End-to-end', 'travel and aftercare plan'],
            ].map(([value, label]) => (
              <div key={label} className="min-w-[120px]">
                <p className="font-serif text-3xl text-[#9b7028]">{value}</p>
                <p className="mt-1 text-xs text-[#77736c]">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-[#e7e1d7] bg-white py-16 lg:py-20">
        <div className="mx-auto grid max-w-[1080px] gap-10 px-5 lg:grid-cols-[.7fr_1.3fr] lg:gap-16 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a47628]">
              Plan with clarity
            </p>
            <h2 className="mt-3 font-serif text-4xl tracking-[-0.03em] text-[#2b2a26]">
              Before you travel
            </h2>
            <p className="mt-4 leading-7 text-[#706c64]">
              Practical questions to discuss with your provider, coordinator, and local clinician
              before making a decision.
            </p>
          </div>
          <div className="divide-y divide-[#e7e1d7] border-y border-[#e7e1d7]">
            {faqs.map((item, index) => {
              const isOpen = openFaq === index
              return (
                <div key={item.question}>
                  <button
                    onClick={() => setOpenFaq(isOpen ? -1 : index)}
                    className="flex w-full items-center justify-between gap-6 py-5 text-left"
                    aria-expanded={isOpen}
                  >
                    <span className="font-semibold text-[#393731]">{item.question}</span>
                    <span
                      className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[#ddd5c9] text-[#9b7028] transition ${isOpen ? 'rotate-45 bg-[#f1e7d6]' : ''}`}
                    >
                      <Icon name="plus" className="h-4 w-4" />
                    </span>
                  </button>
                  {isOpen && (
                    <p className="max-w-2xl pb-5 pr-12 text-sm leading-6 text-[#706c64]">
                      {item.answer}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <footer className="border-t border-[#e7e1d7] bg-white">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-5 px-5 py-8 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <div className="flex items-center gap-2 text-lg font-bold">
            <span className="grid h-8 w-8 place-items-center rounded-[9px] bg-[#a47628] text-white">
              <Icon name="plus" className="h-4 w-4" />
            </span>
            MediGo
          </div>
          <p className="text-xs text-[#817d75]">
            © 2026 MediGo Health. Information is indicative and not medical advice.
          </p>
          <div className="flex gap-5 text-xs font-semibold text-[#69645c]">
            <a href="#">Privacy</a>
            <a href="#">Terms</a>
            <a href="#">Contact</a>
          </div>
        </div>
      </footer>
      {selectedTreatment && (
        <div
          className="fixed inset-0 z-[90] grid place-items-center bg-[#211f1b]/65 p-4 backdrop-blur-sm"
          onClick={() => setSelectedTreatment(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white p-7 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-[#f1e7d6] text-[#a47628]">
                <Icon name={selectedTreatment.icon} />
              </span>
              <button
                onClick={() => setSelectedTreatment(null)}
                className="grid h-9 w-9 place-items-center rounded-full border border-[#ded7cc]"
                aria-label="Close treatment details"
              >
                <Icon name="x" className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-[#a47628]">
              Treatment category
            </p>
            <h2 className="mt-2 font-serif text-3xl text-[#2b2a26]">{selectedTreatment.name}</h2>
            <p className="mt-3 leading-7 text-[#706c64]">
              {selectedTreatment.detail}. MediGo can help you request matched, provider-specific
              offers with written inclusions and exclusions.
            </p>
            <button
              onClick={() => {
                setSelectedTreatment(null)
                setShowOnboarding(true)
              }}
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-[#302e2a] py-3.5 text-sm font-bold text-white"
            >
              Start a care request <Icon name="arrow" className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
      {showOnboarding && (
        <OnboardingModal
          onClose={() => setShowOnboarding(false)}
          onComplete={(profile) => {
            setPatientProfile(profile ?? null)
            setShowOnboarding(false)
            setShowPatientApp(true)
          }}
        />
      )}
    </main>
  )
}
