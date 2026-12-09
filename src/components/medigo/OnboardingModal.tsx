'use client'

import { useState } from 'react'
import type { PatientProfile } from './PatientApp'
import { backupVault, createPatient, generateRecoveryCode, isValidHealthId, restoreVault } from '../../lib/api'

const normCode = (value: string) =>
  (value.toUpperCase().replace(/[^A-Z0-9]/g, '').match(/.{1,4}/g) ?? []).join('-')

type History = {
  bloodGroup: string
  diabetes: string
  hypertension: string
  heartConditions: string[]
  otherConditions: string[]
  currentCondition: Record<string, string>
  conditionDetails: { condition: string; diagnosisDate: string; treatment: string }[]
  surgeries: {
    procedure: string
    date: string
    year: string
    hospital: string
    complications: string
    notes: string
  }[]
  hospitalizations: { reason: string; date: string; duration: string; hospital: string }[]
  bloodTransfusion: string
  allergies: { allergen: string; category: string; reaction: string; severity: string }[]
  anaphylaxisHistory: string
  medications: { name: string; dose: string; frequency: string }[]
  supplements: string
  recentlyStoppedMedications: string
  medicationSideEffects: string
  familyHistory: { condition: string; relative: string; notes: string }[]
  smokingStatus: string
  lifestyle: Record<string, string | number>
  reproductiveHealth: Record<string, string | number>
  investigations: {
    recentTests: string[]
    testDetails: string
    hasMedicalReports: string
    canProvideRecords: string
  }
  treatmentRequirements: { assistanceType: string[]; [key: string]: string | string[] }
  physicalLimitations: string
  additionalNotes: string
  medicalSharingConsent: boolean
  accuracyConfirmed: boolean
  signatureName: string
}

const inputClass =
  'w-full rounded-xl border border-[#ded7cc] bg-white px-3.5 py-3 text-sm outline-none transition focus:border-[#b58a3f] focus:ring-2 focus:ring-[#e8d7b4]'

const heartOptions = [
  ['coronary_artery_disease', 'Coronary artery disease'],
  ['arrhythmia', 'Arrhythmia'],
  ['heart_failure', 'Heart failure'],
  ['valve_disease', 'Heart valve disease'],
  ['congenital', 'Congenital heart condition'],
  ['previous_heart_attack', 'Previous heart attack'],
  ['other_or_unsure', 'Other / unsure'],
]

const conditionOptions = [
  ['respiratory', 'Asthma or respiratory disease'],
  ['kidney_disease', 'Kidney disease'],
  ['liver_disease', 'Liver disease'],
  ['stroke_tia', 'Neurological disorder / stroke'],
  ['clotting_disorder', 'Blood clotting disorder'],
  ['cancer', 'Cancer'],
  ['thyroid', 'Thyroid disorder'],
  ['epilepsy', 'Epilepsy or seizures'],
  ['arthritis', 'Arthritis or joint disorder'],
  ['gastrointestinal', 'Gastrointestinal disorder'],
  ['mental_health', 'Mental health condition'],
  ['infectious_disease', 'Infectious disease'],
  ['none', 'None of these'],
]

const investigationOptions = [
  ['blood_tests', 'Blood tests'],
  ['xray', 'X-rays'],
  ['mri', 'MRI scans'],
  ['ct', 'CT scans'],
  ['ultrasound', 'Ultrasound'],
  ['ecg_echo', 'ECG / Echocardiogram'],
  ['biopsy', 'Biopsy'],
  ['other', 'Other'],
]

const assistanceOptions = [
  ['consultation', 'Consultation'],
  ['diagnosis', 'Diagnosis'],
  ['surgery', 'Surgery'],
  ['medical_treatment', 'Medical treatment'],
  ['second_opinion', 'Second opinion'],
  ['rehabilitation', 'Rehabilitation'],
  ['preventive_care', 'Preventive healthcare'],
  ['other', 'Other'],
]

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-xs font-semibold text-[#5f5a52]">
      {label}
      <div className="mt-1.5">{children}</div>
    </label>
  )
}

function Checks({
  options,
  values,
  onToggle,
}: {
  options: string[][]
  values: string[]
  onToggle: (value: string) => void
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map(([value, label]) => (
        <label
          key={value}
          className="flex items-center gap-2 rounded-xl border border-[#e7e1d7] bg-white p-3 text-xs"
        >
          <input
            type="checkbox"
            className="accent-[#a47628]"
            checked={values.includes(value)}
            onChange={() => onToggle(value)}
          />
          {label}
        </label>
      ))}
    </div>
  )
}

const emptyHistory: History = {
  bloodGroup: 'Unknown',
  diabetes: 'none',
  hypertension: 'none',
  heartConditions: [],
  otherConditions: ['none'],
  currentCondition: {
    primaryConcern: '',
    symptoms: '',
    symptomOnset: '',
    severity: 'mild',
    frequency: 'occasional',
    recentlyWorsened: 'no',
    hasDiagnosis: 'no',
    diagnosis: '',
    diagnosisDate: '',
    diagnosingProvider: '',
    previousTreatment: '',
  },
  conditionDetails: [],
  surgeries: [],
  hospitalizations: [],
  bloodTransfusion: 'no',
  allergies: [],
  anaphylaxisHistory: 'no',
  medications: [],
  supplements: '',
  recentlyStoppedMedications: '',
  medicationSideEffects: '',
  familyHistory: [],
  smokingStatus: 'never',
  lifestyle: {
    alcoholUse: 'never',
    physicalActivity: 'occasional',
    diet: 'other',
    sleepHours: '',
    sleepDifficulties: '',
    occupation: '',
    significantStress: 'no',
  },
  reproductiveHealth: {
    currentlyPregnant: 'not_applicable',
    previousPregnancies: '',
    lastMenstrualPeriod: '',
    knownConditions: '',
    previousProcedures: '',
    fertilityTreatment: 'not_applicable',
  },
  investigations: {
    recentTests: [],
    testDetails: '',
    hasMedicalReports: 'no',
    canProvideRecords: 'no',
  },
  treatmentRequirements: {
    assistanceType: [],
    specialistConsulted: 'no',
    internationalTreatment: 'unsure',
    preferredCountry: '',
    preferredHospital: '',
    preferredDoctor: '',
    desiredStartDate: '',
    budgetAmount: '',
    budgetCurrency: 'USD',
  },
  physicalLimitations: '',
  additionalNotes: '',
  medicalSharingConsent: false,
  accuracyConfirmed: false,
  signatureName: '',
}

export default function OnboardingModal({
  onClose,
  onComplete,
}: {
  onClose: () => void
  onComplete: (profile?: PatientProfile) => void
}) {
  const totalSteps = 10
  const [mode, setMode] = useState<'signup' | 'login'>('signup')
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [loginId, setLoginId] = useState('')
  const [loginCode, setLoginCode] = useState('')
  const [account, setAccount] = useState({
    email: '',
    fullName: '',
    dateOfBirth: '',
    sexAtBirth: 'not_disclosed',
    phone: '',
    nationality: '',
    countryOfResidence: '',
    preferredLanguage: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelationship: '',
  })
  const [history, setHistory] = useState<History>(emptyHistory)
  const [surgery, setSurgery] = useState({
    procedure: '',
    date: '',
    year: '',
    hospital: '',
    complications: 'none',
    notes: '',
  })
  const [hospitalization, setHospitalization] = useState({
    reason: '',
    date: '',
    duration: '',
    hospital: '',
  })
  const [allergyText, setAllergyText] = useState('')
  const [allergyReaction, setAllergyReaction] = useState('')
  const [allergyCategory, setAllergyCategory] = useState('medication')
  const [medicationText, setMedicationText] = useState('')
  const [familyConditions, setFamilyConditions] = useState<string[]>([])
  const [familyDetail, setFamilyDetail] = useState('')
  const [pastConditionNotes, setPastConditionNotes] = useState('')

  const startQuestionnaire = () => {
    if (
      !account.fullName.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.email)
    ) {
      setError('Enter your name and a valid email address.')
      return
    }
    setError('')
    setStep(1)
  }

  const complete = async () => {
    if (
      !history.medicalSharingConsent ||
      !history.accuracyConfirmed ||
      !history.signatureName.trim()
    ) {
      setError('Consent, accuracy confirmation, and your typed signature are required.')
      return
    }
    const conditionDetails = pastConditionNotes.trim()
      ? [
          {
            condition: 'Additional past medical history',
            diagnosisDate: '',
            treatment: pastConditionNotes,
          },
        ]
      : []
    const familyHistory = familyConditions.map((condition) => ({
      condition,
      relative: familyDetail,
      notes: '',
    }))
    const conditions = [
      history.diabetes !== 'none' ? history.diabetes.replaceAll('_', ' ') : '',
      history.hypertension !== 'none' ? `hypertension (${history.hypertension})` : '',
      ...history.heartConditions.map((item) => item.replaceAll('_', ' ')),
      ...history.otherConditions
        .filter((item) => item !== 'none')
        .map((item) => item.replaceAll('_', ' ')),
    ].filter(Boolean)
    setBusy(true)
    setError('')
    try {
      // The full record is encrypted and stored on this device only.
      const patient = await createPatient({
        name: account.fullName.trim(),
        email: account.email.trim(),
        dob: account.dateOfBirth,
        sex: account.sexAtBirth,
        phone: account.phone,
        nationality: account.nationality,
        bloodGroup: history.bloodGroup,
        allergies: history.allergies.map((item) => item.allergen),
        conditions,
        medications: history.medications.map((item) =>
          [item.name, item.dose].filter(Boolean).join(' '),
        ),
        emergencyContact: {
          name: account.emergencyContactName,
          phone: account.emergencyContactPhone,
          relation: account.emergencyContactRelationship,
        },
        medicalHistory: { ...history, conditionDetails, familyHistory },
      })
      // Optional encrypted cloud backup. Only ciphertext leaves the device.
      const code = generateRecoveryCode()
      let recoveryCode: string | undefined
      try {
        await backupVault(patient.id, code)
        recoveryCode = code
      } catch {
        recoveryCode = undefined
      }
      onComplete({
        name: account.fullName,
        email: account.email,
        bloodGroup: history.bloodGroup,
        allergies: history.allergies.map((item) => item.allergen),
        conditions,
        medications: history.medications.map((item) => item.name),
        healthId: patient.id,
        recoveryCode,
      })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not create your Health ID.')
    } finally {
      setBusy(false)
    }
  }

  const login = async () => {
    const id = loginId.replace(/\s/g, '')
    if (!isValidHealthId(id) || !loginCode.trim()) {
      setError('Enter your 12-digit Health ID and the recovery code you saved.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const p: any = await restoreVault(id, normCode(loginCode))
      onComplete({
        name: p.name,
        email: p.email,
        bloodGroup: p.bloodGroup ?? 'Unknown',
        allergies: p.allergies ?? [],
        conditions: p.conditions ?? [],
        medications: p.medications ?? [],
        healthId: p.id,
      })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not sign in.')
    } finally {
      setBusy(false)
    }
  }

  const toggle = (key: 'heartConditions' | 'otherConditions', value: string) => {
    setHistory((current) => {
      const list = current[key]
      let next = list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
      if (key === 'otherConditions') {
        if (value === 'none' && !list.includes('none')) next = ['none']
        if (value !== 'none') next = next.filter((item) => item !== 'none')
      }
      return { ...current, [key]: next }
    })
  }

  const toggleList = (values: string[], value: string, update: (next: string[]) => void) =>
    update(values.includes(value) ? values.filter((item) => item !== value) : [...values, value])

  const sectionLabel = `Step ${step + 1} of ${totalSteps}`
  const progress = mode === 'signup' ? ((step + 1) / totalSteps) * 100 : 100
  const setCurrent = (key: string, value: string) =>
    setHistory({ ...history, currentCondition: { ...history.currentCondition, [key]: value } })

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-[#211f1b]/70 p-4 backdrop-blur-sm">
      <div className="mx-auto my-4 w-full max-w-3xl overflow-hidden rounded-3xl bg-[#fbfaf7] shadow-2xl sm:my-10">
        <div className="flex items-center justify-between border-b border-[#e7e1d7] bg-white px-5 py-4 sm:px-7">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-[#a47628] font-bold text-white">
              +
            </span>
            <div>
              <p className="font-bold">MediGo</p>
              <p className="text-[11px] text-[#817d75]">Secure patient onboarding</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full border border-[#ded7cc] text-lg"
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <div className="h-1 bg-[#eee9df]">
          <div className="h-full bg-[#b88736] transition-all" style={{ width: `${progress}%` }} />
        </div>
        <div className="p-5 sm:p-8">
          {step === 0 && (
            <div className="mb-7 flex rounded-xl bg-[#f1ece4] p-1 text-sm font-semibold">
              <button
                onClick={() => {
                  setMode('signup')
                  setError('')
                }}
                className={`flex-1 rounded-lg py-2 ${mode === 'signup' ? 'bg-white text-[#806024] shadow-sm' : 'text-[#777168]'}`}
              >
                Create account
              </button>
              <button
                onClick={() => {
                  setMode('login')
                  setError('')
                }}
                className={`flex-1 rounded-lg py-2 ${mode === 'login' ? 'bg-white text-[#806024] shadow-sm' : 'text-[#777168]'}`}
              >
                Sign in
              </button>
            </div>
          )}
          {mode === 'login' ? (
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#a47628]">
                Welcome back
              </p>
              <h2 className="mt-2 font-serif text-3xl">Sign in to your care journey</h2>
              <p className="mt-2 text-sm text-[#777168]">
                Use the Health ID and recovery code you saved when you created your account.
              </p>
              <div className="mt-6 space-y-4">
                <Field label="Health ID">
                  <input
                    inputMode="numeric"
                    className={inputClass}
                    value={loginId}
                    placeholder="12 digits"
                    onChange={(e) => setLoginId(e.target.value)}
                  />
                </Field>
                <Field label="Recovery code">
                  <input
                    className={`${inputClass} font-mono uppercase`}
                    value={loginCode}
                    placeholder="XXXX-XXXX-XXXX-XXXX"
                    onChange={(e) => setLoginCode(e.target.value)}
                  />
                </Field>
              </div>
              {error && (
                <p className="mt-4 rounded-xl bg-[#f5e7e2] p-3 text-sm text-[#855a4b]">{error}</p>
              )}
              <button
                disabled={busy}
                onClick={login}
                className="mt-6 w-full rounded-xl bg-[#302e2a] py-3.5 text-sm font-bold text-white disabled:opacity-50"
              >
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
            </div>
          ) : (
            <>
              {step === 0 && (
                <section>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#a47628]">
                    {sectionLabel}
                  </p>
                  <h2 className="mt-2 font-serif text-3xl">Create your secure account</h2>
                  <p className="mt-2 text-sm text-[#777168]">
                    Enter your account details, then continue with your medical information.
                  </p>
                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <Field label="Full name">
                      <input
                        className={inputClass}
                        value={account.fullName}
                        onChange={(e) => setAccount({ ...account, fullName: e.target.value })}
                      />
                    </Field>
                    <Field label="Email address">
                      <input
                        type="email"
                        className={inputClass}
                        value={account.email}
                        onChange={(e) => setAccount({ ...account, email: e.target.value })}
                      />
                    </Field>
                  </div>
                </section>
              )}
              {step === 1 && (
                <section>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#a47628]">
                    {sectionLabel} · Personal information
                  </p>
                  <h2 className="mt-2 font-serif text-3xl">About you</h2>
                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <Field label="Date of birth">
                      <input
                        type="date"
                        className={inputClass}
                        value={account.dateOfBirth}
                        onChange={(e) => setAccount({ ...account, dateOfBirth: e.target.value })}
                      />
                    </Field>
                    <Field label="Gender / sex at birth">
                      <select
                        className={inputClass}
                        value={account.sexAtBirth}
                        onChange={(e) => setAccount({ ...account, sexAtBirth: e.target.value })}
                      >
                        <option value="female">Female</option>
                        <option value="male">Male</option>
                        <option value="intersex">Intersex</option>
                        <option value="not_disclosed">Prefer not to say</option>
                      </select>
                    </Field>
                    <Field label="Nationality">
                      <input
                        className={inputClass}
                        value={account.nationality}
                        onChange={(e) => setAccount({ ...account, nationality: e.target.value })}
                      />
                    </Field>
                    <Field label="Country of residence">
                      <input
                        className={inputClass}
                        value={account.countryOfResidence}
                        onChange={(e) =>
                          setAccount({ ...account, countryOfResidence: e.target.value })
                        }
                      />
                    </Field>
                    <Field label="Contact number">
                      <input
                        className={inputClass}
                        value={account.phone}
                        onChange={(e) => setAccount({ ...account, phone: e.target.value })}
                      />
                    </Field>
                    <Field label="Preferred language">
                      <input
                        className={inputClass}
                        value={account.preferredLanguage}
                        onChange={(e) =>
                          setAccount({ ...account, preferredLanguage: e.target.value })
                        }
                      />
                    </Field>
                    <Field label="Blood group">
                      <select
                        className={inputClass}
                        value={history.bloodGroup}
                        onChange={(e) => setHistory({ ...history, bloodGroup: e.target.value })}
                      >
                        {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'].map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Emergency contact name">
                      <input
                        className={inputClass}
                        value={account.emergencyContactName}
                        onChange={(e) =>
                          setAccount({ ...account, emergencyContactName: e.target.value })
                        }
                      />
                    </Field>
                    <Field label="Emergency contact number">
                      <input
                        className={inputClass}
                        value={account.emergencyContactPhone}
                        onChange={(e) =>
                          setAccount({ ...account, emergencyContactPhone: e.target.value })
                        }
                      />
                    </Field>
                    <Field label="Relationship">
                      <input
                        className={inputClass}
                        value={account.emergencyContactRelationship}
                        onChange={(e) =>
                          setAccount({ ...account, emergencyContactRelationship: e.target.value })
                        }
                      />
                    </Field>
                  </div>
                </section>
              )}
              {step === 2 && (
                <section>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#a47628]">
                    {sectionLabel} · Current medical condition
                  </p>
                  <h2 className="mt-2 font-serif text-3xl">What brings you to MediGo?</h2>
                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <Field label="Primary medical concern">
                        <textarea
                          rows={3}
                          className={inputClass}
                          value={history.currentCondition.primaryConcern}
                          onChange={(e) => setCurrent('primaryConcern', e.target.value)}
                        />
                      </Field>
                    </div>
                    <div className="sm:col-span-2">
                      <Field label="Current symptoms">
                        <textarea
                          rows={3}
                          className={inputClass}
                          value={history.currentCondition.symptoms}
                          onChange={(e) => setCurrent('symptoms', e.target.value)}
                        />
                      </Field>
                    </div>
                    <Field label="When symptoms first appeared">
                      <input
                        className={inputClass}
                        value={history.currentCondition.symptomOnset}
                        onChange={(e) => setCurrent('symptomOnset', e.target.value)}
                        placeholder="e.g. 3 months ago"
                      />
                    </Field>
                    <Field label="Severity">
                      <select
                        className={inputClass}
                        value={history.currentCondition.severity}
                        onChange={(e) => setCurrent('severity', e.target.value)}
                      >
                        <option>mild</option>
                        <option>moderate</option>
                        <option>severe</option>
                      </select>
                    </Field>
                    <Field label="Pattern">
                      <select
                        className={inputClass}
                        value={history.currentCondition.frequency}
                        onChange={(e) => setCurrent('frequency', e.target.value)}
                      >
                        <option>constant</option>
                        <option>occasional</option>
                        <option>varies</option>
                      </select>
                    </Field>
                    <Field label="Worsened recently?">
                      <select
                        className={inputClass}
                        value={history.currentCondition.recentlyWorsened}
                        onChange={(e) => setCurrent('recentlyWorsened', e.target.value)}
                      >
                        <option>yes</option>
                        <option>no</option>
                        <option>unsure</option>
                      </select>
                    </Field>
                    <Field label="Received a diagnosis?">
                      <select
                        className={inputClass}
                        value={history.currentCondition.hasDiagnosis}
                        onChange={(e) => setCurrent('hasDiagnosis', e.target.value)}
                      >
                        <option>yes</option>
                        <option>no</option>
                        <option>unsure</option>
                      </select>
                    </Field>
                    <Field label="Diagnosis">
                      <input
                        className={inputClass}
                        value={history.currentCondition.diagnosis}
                        onChange={(e) => setCurrent('diagnosis', e.target.value)}
                      />
                    </Field>
                    <Field label="Diagnosis date">
                      <input
                        type="date"
                        className={inputClass}
                        value={history.currentCondition.diagnosisDate}
                        onChange={(e) => setCurrent('diagnosisDate', e.target.value)}
                      />
                    </Field>
                    <Field label="Diagnosing doctor or hospital">
                      <input
                        className={inputClass}
                        value={history.currentCondition.diagnosingProvider}
                        onChange={(e) => setCurrent('diagnosingProvider', e.target.value)}
                      />
                    </Field>
                    <div className="sm:col-span-2">
                      <Field label="Treatment already received">
                        <textarea
                          rows={3}
                          className={inputClass}
                          value={history.currentCondition.previousTreatment}
                          onChange={(e) => setCurrent('previousTreatment', e.target.value)}
                        />
                      </Field>
                    </div>
                  </div>
                </section>
              )}
              {step === 3 && (
                <section>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#a47628]">
                    {sectionLabel} · Past medical history
                  </p>
                  <h2 className="mt-2 font-serif text-3xl">Diagnosed conditions</h2>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <Field label="Diabetes">
                      <select
                        className={inputClass}
                        value={history.diabetes}
                        onChange={(e) => setHistory({ ...history, diabetes: e.target.value })}
                      >
                        <option value="none">No diabetes</option>
                        <option value="type_1">Type 1</option>
                        <option value="type_2">Type 2</option>
                        <option value="gestational">Gestational</option>
                        <option value="prediabetes">Prediabetes</option>
                        <option value="other_or_unsure">Other / unsure</option>
                      </select>
                    </Field>
                    <Field label="High blood pressure">
                      <select
                        className={inputClass}
                        value={history.hypertension}
                        onChange={(e) => setHistory({ ...history, hypertension: e.target.value })}
                      >
                        <option value="none">None</option>
                        <option value="controlled">Controlled</option>
                        <option value="uncontrolled">Uncontrolled / high BP</option>
                        <option value="unsure">Unsure</option>
                      </select>
                    </Field>
                  </div>
                  <p className="mt-5 text-xs font-bold">Heart conditions</p>
                  <div className="mt-2">
                    <Checks
                      options={heartOptions}
                      values={history.heartConditions}
                      onToggle={(v) => toggle('heartConditions', v)}
                    />
                  </div>
                  <p className="mt-5 text-xs font-bold">Other conditions</p>
                  <div className="mt-2">
                    <Checks
                      options={conditionOptions}
                      values={history.otherConditions}
                      onToggle={(v) => toggle('otherConditions', v)}
                    />
                  </div>
                  <div className="mt-4">
                    <Field label="Condition, diagnosis date, and treatment details">
                      <textarea
                        rows={4}
                        className={inputClass}
                        value={pastConditionNotes}
                        onChange={(e) => setPastConditionNotes(e.target.value)}
                        placeholder="Write None if not applicable"
                      />
                    </Field>
                  </div>
                </section>
              )}
              {step === 4 && (
                <section>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#a47628]">
                    {sectionLabel} · Surgery and hospitalization
                  </p>
                  <h2 className="mt-2 font-serif text-3xl">Previous procedures</h2>
                  <div className="mt-5 rounded-2xl border border-[#e5ded3] bg-white p-4">
                    <p className="text-sm font-bold">Surgeries or operations</p>
                    {history.surgeries.map((item, i) => (
                      <div
                        key={`${item.procedure}-${i}`}
                        className="mt-2 flex justify-between rounded-xl bg-[#f8f5ef] p-3 text-xs"
                      >
                        <span>
                          {item.procedure} · {item.date || item.year || 'date unknown'} ·{' '}
                          {item.hospital || 'hospital not stated'}
                        </span>
                        <button
                          onClick={() =>
                            setHistory({
                              ...history,
                              surgeries: history.surgeries.filter((_, x) => x !== i),
                            })
                          }
                          className="font-bold text-[#855a4b]"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <input
                        className={inputClass}
                        placeholder="Surgery / operation"
                        value={surgery.procedure}
                        onChange={(e) => setSurgery({ ...surgery, procedure: e.target.value })}
                      />
                      <input
                        type="date"
                        className={inputClass}
                        value={surgery.date}
                        onChange={(e) => setSurgery({ ...surgery, date: e.target.value })}
                      />
                      <input
                        className={inputClass}
                        placeholder="Hospital"
                        value={surgery.hospital}
                        onChange={(e) => setSurgery({ ...surgery, hospital: e.target.value })}
                      />
                      <select
                        className={inputClass}
                        value={surgery.complications}
                        onChange={(e) => setSurgery({ ...surgery, complications: e.target.value })}
                      >
                        <option value="none">No complications</option>
                        <option value="yes">Had complications</option>
                        <option value="unsure">Unsure</option>
                      </select>
                    </div>
                    <button
                      disabled={!surgery.procedure.trim()}
                      onClick={() => {
                        setHistory({ ...history, surgeries: [...history.surgeries, surgery] })
                        setSurgery({
                          procedure: '',
                          date: '',
                          year: '',
                          hospital: '',
                          complications: 'none',
                          notes: '',
                        })
                      }}
                      className="mt-2 text-xs font-bold text-[#9b7028] disabled:opacity-40"
                    >
                      + Add surgery
                    </button>
                  </div>
                  <div className="mt-4 rounded-2xl border border-[#e5ded3] bg-white p-4">
                    <p className="text-sm font-bold">Hospitalizations</p>
                    {history.hospitalizations.map((item, i) => (
                      <div
                        key={`${item.reason}-${i}`}
                        className="mt-2 flex justify-between rounded-xl bg-[#f8f5ef] p-3 text-xs"
                      >
                        <span>
                          {item.reason} · {item.duration || 'duration not stated'}
                        </span>
                        <button
                          onClick={() =>
                            setHistory({
                              ...history,
                              hospitalizations: history.hospitalizations.filter((_, x) => x !== i),
                            })
                          }
                          className="font-bold text-[#855a4b]"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <input
                        className={inputClass}
                        placeholder="Reason"
                        value={hospitalization.reason}
                        onChange={(e) =>
                          setHospitalization({ ...hospitalization, reason: e.target.value })
                        }
                      />
                      <input
                        className={inputClass}
                        placeholder="Duration"
                        value={hospitalization.duration}
                        onChange={(e) =>
                          setHospitalization({ ...hospitalization, duration: e.target.value })
                        }
                      />
                      <input
                        type="date"
                        className={inputClass}
                        value={hospitalization.date}
                        onChange={(e) =>
                          setHospitalization({ ...hospitalization, date: e.target.value })
                        }
                      />
                      <input
                        className={inputClass}
                        placeholder="Hospital"
                        value={hospitalization.hospital}
                        onChange={(e) =>
                          setHospitalization({ ...hospitalization, hospital: e.target.value })
                        }
                      />
                    </div>
                    <button
                      disabled={!hospitalization.reason.trim()}
                      onClick={() => {
                        setHistory({
                          ...history,
                          hospitalizations: [...history.hospitalizations, hospitalization],
                        })
                        setHospitalization({ reason: '', date: '', duration: '', hospital: '' })
                      }}
                      className="mt-2 text-xs font-bold text-[#9b7028] disabled:opacity-40"
                    >
                      + Add hospitalization
                    </button>
                  </div>
                  <div className="mt-4">
                    <Field label="Have you received a blood transfusion?">
                      <select
                        className={inputClass}
                        value={history.bloodTransfusion}
                        onChange={(e) =>
                          setHistory({ ...history, bloodTransfusion: e.target.value })
                        }
                      >
                        <option>no</option>
                        <option>yes</option>
                        <option>unsure</option>
                      </select>
                    </Field>
                  </div>
                </section>
              )}
              {step === 5 && (
                <section>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#a47628]">
                    {sectionLabel} · Medication and allergies
                  </p>
                  <h2 className="mt-2 font-serif text-3xl">Medicines and reactions</h2>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <Field label="Current medications (comma separated)">
                      <textarea
                        rows={3}
                        className={inputClass}
                        value={medicationText}
                        onChange={(e) => {
                          setMedicationText(e.target.value)
                          setHistory({
                            ...history,
                            medications: e.target.value
                              .split(',')
                              .map((x) => x.trim())
                              .filter(Boolean)
                              .map((name) => ({ name, dose: '', frequency: '' })),
                          })
                        }}
                        placeholder="Name and dosage, or None"
                      />
                    </Field>
                    <Field label="Vitamins, supplements, or herbal medicines">
                      <textarea
                        rows={3}
                        className={inputClass}
                        value={history.supplements}
                        onChange={(e) => setHistory({ ...history, supplements: e.target.value })}
                      />
                    </Field>
                    <Field label="Recently stopped medications">
                      <textarea
                        rows={3}
                        className={inputClass}
                        value={history.recentlyStoppedMedications}
                        onChange={(e) =>
                          setHistory({ ...history, recentlyStoppedMedications: e.target.value })
                        }
                      />
                    </Field>
                    <Field label="Medication side effects">
                      <textarea
                        rows={3}
                        className={inputClass}
                        value={history.medicationSideEffects}
                        onChange={(e) =>
                          setHistory({ ...history, medicationSideEffects: e.target.value })
                        }
                      />
                    </Field>
                  </div>
                  <div className="mt-5 rounded-2xl border border-[#e5ded3] bg-white p-4">
                    <p className="text-sm font-bold">Known allergies</p>
                    {history.allergies.map((item, i) => (
                      <div
                        key={`${item.allergen}-${i}`}
                        className="mt-2 flex justify-between rounded-xl bg-[#f8f5ef] p-3 text-xs"
                      >
                        <span>
                          {item.allergen} · {item.category} ·{' '}
                          {item.reaction || 'reaction not stated'}
                        </span>
                        <button
                          onClick={() =>
                            setHistory({
                              ...history,
                              allergies: history.allergies.filter((_, x) => x !== i),
                            })
                          }
                          className="font-bold text-[#855a4b]"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    <div className="mt-3 grid gap-2 sm:grid-cols-3">
                      <input
                        className={inputClass}
                        placeholder="Allergen"
                        value={allergyText}
                        onChange={(e) => setAllergyText(e.target.value)}
                      />
                      <select
                        className={inputClass}
                        value={allergyCategory}
                        onChange={(e) => setAllergyCategory(e.target.value)}
                      >
                        <option value="medication">Medication</option>
                        <option value="food">Food</option>
                        <option value="environmental">Dust / pollen</option>
                        <option value="latex">Latex</option>
                        <option value="insect">Insect sting</option>
                        <option value="other">Other</option>
                      </select>
                      <input
                        className={inputClass}
                        placeholder="Reaction"
                        value={allergyReaction}
                        onChange={(e) => setAllergyReaction(e.target.value)}
                      />
                    </div>
                    <button
                      disabled={!allergyText.trim()}
                      onClick={() => {
                        setHistory({
                          ...history,
                          allergies: [
                            ...history.allergies,
                            {
                              allergen: allergyText,
                              category: allergyCategory,
                              reaction: allergyReaction,
                              severity: 'unknown',
                            },
                          ],
                        })
                        setAllergyText('')
                        setAllergyReaction('')
                      }}
                      className="mt-2 text-xs font-bold text-[#9b7028] disabled:opacity-40"
                    >
                      + Add allergy
                    </button>
                  </div>
                  <div className="mt-4">
                    <Field label="History of anaphylaxis?">
                      <select
                        className={inputClass}
                        value={history.anaphylaxisHistory}
                        onChange={(e) =>
                          setHistory({ ...history, anaphylaxisHistory: e.target.value })
                        }
                      >
                        <option>no</option>
                        <option>yes</option>
                        <option>unsure</option>
                      </select>
                    </Field>
                  </div>
                </section>
              )}
              {step === 6 && (
                <section>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#a47628]">
                    {sectionLabel} · Family and lifestyle
                  </p>
                  <h2 className="mt-2 font-serif text-3xl">Family and personal history</h2>
                  <p className="mt-5 text-xs font-bold">Immediate family history</p>
                  <div className="mt-2">
                    <Checks
                      options={[
                        ['diabetes', 'Diabetes'],
                        ['heart_disease', 'Heart disease'],
                        ['hypertension', 'High blood pressure'],
                        ['cancer', 'Cancer'],
                        ['kidney_disease', 'Kidney disease'],
                        ['genetic', 'Genetic disorder'],
                        ['neurological', 'Neurological disorder'],
                        ['other', 'Other'],
                        ['none', 'No known family history'],
                      ]}
                      values={familyConditions}
                      onToggle={(v) => toggleList(familyConditions, v, setFamilyConditions)}
                    />
                  </div>
                  <div className="mt-4">
                    <Field label="Affected family member(s) and details">
                      <textarea
                        rows={3}
                        className={inputClass}
                        value={familyDetail}
                        onChange={(e) => setFamilyDetail(e.target.value)}
                      />
                    </Field>
                  </div>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <Field label="Smoking">
                      <select
                        className={inputClass}
                        value={history.smokingStatus}
                        onChange={(e) => setHistory({ ...history, smokingStatus: e.target.value })}
                      >
                        <option value="never">Never</option>
                        <option value="former">Formerly</option>
                        <option value="current">Currently</option>
                      </select>
                    </Field>
                    <Field label="Alcohol">
                      <select
                        className={inputClass}
                        value={String(history.lifestyle.alcoholUse)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            lifestyle: { ...history.lifestyle, alcoholUse: e.target.value },
                          })
                        }
                      >
                        <option>never</option>
                        <option>occasional</option>
                        <option>regular</option>
                      </select>
                    </Field>
                    <Field label="Physical activity">
                      <select
                        className={inputClass}
                        value={String(history.lifestyle.physicalActivity)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            lifestyle: { ...history.lifestyle, physicalActivity: e.target.value },
                          })
                        }
                      >
                        <option>yes</option>
                        <option>no</option>
                        <option>occasional</option>
                      </select>
                    </Field>
                    <Field label="Diet">
                      <select
                        className={inputClass}
                        value={String(history.lifestyle.diet)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            lifestyle: { ...history.lifestyle, diet: e.target.value },
                          })
                        }
                      >
                        <option value="vegetarian">Vegetarian</option>
                        <option value="non_vegetarian">Non-vegetarian</option>
                        <option value="vegan">Vegan</option>
                        <option value="other">Other</option>
                      </select>
                    </Field>
                    <Field label="Sleep hours per night">
                      <input
                        type="number"
                        min="0"
                        max="24"
                        className={inputClass}
                        value={history.lifestyle.sleepHours}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            lifestyle: { ...history.lifestyle, sleepHours: e.target.value },
                          })
                        }
                      />
                    </Field>
                    <Field label="Sleep difficulties">
                      <input
                        className={inputClass}
                        value={String(history.lifestyle.sleepDifficulties)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            lifestyle: { ...history.lifestyle, sleepDifficulties: e.target.value },
                          })
                        }
                      />
                    </Field>
                    <Field label="Occupation">
                      <input
                        className={inputClass}
                        value={String(history.lifestyle.occupation)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            lifestyle: { ...history.lifestyle, occupation: e.target.value },
                          })
                        }
                      />
                    </Field>
                    <Field label="Significant stress">
                      <select
                        className={inputClass}
                        value={String(history.lifestyle.significantStress)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            lifestyle: { ...history.lifestyle, significantStress: e.target.value },
                          })
                        }
                      >
                        <option>no</option>
                        <option>yes</option>
                        <option>sometimes</option>
                      </select>
                    </Field>
                  </div>
                </section>
              )}
              {step === 7 && (
                <section>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#a47628]">
                    {sectionLabel} · Reproductive health and tests
                  </p>
                  <h2 className="mt-2 font-serif text-3xl">Relevant health investigations</h2>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <Field label="Currently pregnant">
                      <select
                        className={inputClass}
                        value={String(history.reproductiveHealth.currentlyPregnant)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            reproductiveHealth: {
                              ...history.reproductiveHealth,
                              currentlyPregnant: e.target.value,
                            },
                          })
                        }
                      >
                        <option>not_applicable</option>
                        <option>no</option>
                        <option>yes</option>
                        <option>unsure</option>
                      </select>
                    </Field>
                    <Field label="Number of previous pregnancies">
                      <input
                        type="number"
                        min="0"
                        className={inputClass}
                        value={history.reproductiveHealth.previousPregnancies}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            reproductiveHealth: {
                              ...history.reproductiveHealth,
                              previousPregnancies: e.target.value,
                            },
                          })
                        }
                      />
                    </Field>
                    <Field label="Last menstrual period">
                      <input
                        type="date"
                        className={inputClass}
                        value={String(history.reproductiveHealth.lastMenstrualPeriod)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            reproductiveHealth: {
                              ...history.reproductiveHealth,
                              lastMenstrualPeriod: e.target.value,
                            },
                          })
                        }
                      />
                    </Field>
                    <Field label="Receiving fertility treatment">
                      <select
                        className={inputClass}
                        value={String(history.reproductiveHealth.fertilityTreatment)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            reproductiveHealth: {
                              ...history.reproductiveHealth,
                              fertilityTreatment: e.target.value,
                            },
                          })
                        }
                      >
                        <option>not_applicable</option>
                        <option>no</option>
                        <option>yes</option>
                      </select>
                    </Field>
                    <Field label="Known reproductive or gynecological conditions">
                      <textarea
                        rows={3}
                        className={inputClass}
                        value={String(history.reproductiveHealth.knownConditions)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            reproductiveHealth: {
                              ...history.reproductiveHealth,
                              knownConditions: e.target.value,
                            },
                          })
                        }
                      />
                    </Field>
                    <Field label="Previous reproductive procedures">
                      <textarea
                        rows={3}
                        className={inputClass}
                        value={String(history.reproductiveHealth.previousProcedures)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            reproductiveHealth: {
                              ...history.reproductiveHealth,
                              previousProcedures: e.target.value,
                            },
                          })
                        }
                      />
                    </Field>
                  </div>
                  <p className="mt-6 text-xs font-bold">Recent tests</p>
                  <div className="mt-2">
                    <Checks
                      options={investigationOptions}
                      values={history.investigations.recentTests}
                      onToggle={(v) =>
                        setHistory({
                          ...history,
                          investigations: {
                            ...history.investigations,
                            recentTests: history.investigations.recentTests.includes(v)
                              ? history.investigations.recentTests.filter((x) => x !== v)
                              : [...history.investigations.recentTests, v],
                          },
                        })
                      }
                    />
                  </div>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <Field label="Test details">
                      <textarea
                        rows={3}
                        className={inputClass}
                        value={history.investigations.testDetails}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            investigations: {
                              ...history.investigations,
                              testDetails: e.target.value,
                            },
                          })
                        }
                      />
                    </Field>
                    <div className="space-y-4">
                      <Field label="Do you have medical reports?">
                        <select
                          className={inputClass}
                          value={history.investigations.hasMedicalReports}
                          onChange={(e) =>
                            setHistory({
                              ...history,
                              investigations: {
                                ...history.investigations,
                                hasMedicalReports: e.target.value,
                              },
                            })
                          }
                        >
                          <option>no</option>
                          <option>yes</option>
                        </select>
                      </Field>
                      <Field label="Can you provide copies?">
                        <select
                          className={inputClass}
                          value={history.investigations.canProvideRecords}
                          onChange={(e) =>
                            setHistory({
                              ...history,
                              investigations: {
                                ...history.investigations,
                                canProvideRecords: e.target.value,
                              },
                            })
                          }
                        >
                          <option>no</option>
                          <option>yes</option>
                          <option>partially</option>
                        </select>
                      </Field>
                    </div>
                  </div>
                </section>
              )}
              {step === 8 && (
                <section>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#a47628]">
                    {sectionLabel} · Treatment requirements
                  </p>
                  <h2 className="mt-2 font-serif text-3xl">What care are you seeking?</h2>
                  <div className="mt-5">
                    <Checks
                      options={assistanceOptions}
                      values={history.treatmentRequirements.assistanceType}
                      onToggle={(v) =>
                        setHistory({
                          ...history,
                          treatmentRequirements: {
                            ...history.treatmentRequirements,
                            assistanceType: history.treatmentRequirements.assistanceType.includes(v)
                              ? history.treatmentRequirements.assistanceType.filter((x) => x !== v)
                              : [...history.treatmentRequirements.assistanceType, v],
                          },
                        })
                      }
                    />
                  </div>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <Field label="Already consulted a specialist?">
                      <select
                        className={inputClass}
                        value={String(history.treatmentRequirements.specialistConsulted)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            treatmentRequirements: {
                              ...history.treatmentRequirements,
                              specialistConsulted: e.target.value,
                            },
                          })
                        }
                      >
                        <option>no</option>
                        <option>yes</option>
                      </select>
                    </Field>
                    <Field label="Seeking treatment abroad?">
                      <select
                        className={inputClass}
                        value={String(history.treatmentRequirements.internationalTreatment)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            treatmentRequirements: {
                              ...history.treatmentRequirements,
                              internationalTreatment: e.target.value,
                            },
                          })
                        }
                      >
                        <option>unsure</option>
                        <option>no</option>
                        <option>yes</option>
                      </select>
                    </Field>
                    <Field label="Preferred country">
                      <input
                        className={inputClass}
                        value={String(history.treatmentRequirements.preferredCountry)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            treatmentRequirements: {
                              ...history.treatmentRequirements,
                              preferredCountry: e.target.value,
                            },
                          })
                        }
                      />
                    </Field>
                    <Field label="Preferred hospital">
                      <input
                        className={inputClass}
                        value={String(history.treatmentRequirements.preferredHospital)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            treatmentRequirements: {
                              ...history.treatmentRequirements,
                              preferredHospital: e.target.value,
                            },
                          })
                        }
                      />
                    </Field>
                    <Field label="Preferred doctor">
                      <input
                        className={inputClass}
                        value={String(history.treatmentRequirements.preferredDoctor)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            treatmentRequirements: {
                              ...history.treatmentRequirements,
                              preferredDoctor: e.target.value,
                            },
                          })
                        }
                      />
                    </Field>
                    <Field label="Desired treatment start date">
                      <input
                        type="date"
                        className={inputClass}
                        value={String(history.treatmentRequirements.desiredStartDate)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            treatmentRequirements: {
                              ...history.treatmentRequirements,
                              desiredStartDate: e.target.value,
                            },
                          })
                        }
                      />
                    </Field>
                    <Field label="Preferred budget">
                      <input
                        type="number"
                        min="0"
                        className={inputClass}
                        value={String(history.treatmentRequirements.budgetAmount)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            treatmentRequirements: {
                              ...history.treatmentRequirements,
                              budgetAmount: e.target.value,
                            },
                          })
                        }
                      />
                    </Field>
                    <Field label="Currency">
                      <input
                        maxLength={3}
                        className={inputClass}
                        value={String(history.treatmentRequirements.budgetCurrency)}
                        onChange={(e) =>
                          setHistory({
                            ...history,
                            treatmentRequirements: {
                              ...history.treatmentRequirements,
                              budgetCurrency: e.target.value.toUpperCase(),
                            },
                          })
                        }
                      />
                    </Field>
                  </div>
                </section>
              )}
              {step === 9 && (
                <section>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#a47628]">
                    {sectionLabel} · Additional information and consent
                  </p>
                  <h2 className="mt-2 font-serif text-3xl">Review and confirm</h2>
                  <div className="mt-5 grid gap-4">
                    <Field label="Other information the doctor should know">
                      <textarea
                        rows={3}
                        className={inputClass}
                        value={history.additionalNotes}
                        onChange={(e) =>
                          setHistory({ ...history, additionalNotes: e.target.value })
                        }
                      />
                    </Field>
                    <Field label="Physical limitations or special hospital requirements">
                      <textarea
                        rows={3}
                        className={inputClass}
                        value={history.physicalLimitations}
                        onChange={(e) =>
                          setHistory({ ...history, physicalLimitations: e.target.value })
                        }
                      />
                    </Field>
                    <label className="flex items-start gap-3 rounded-xl border border-[#e0d6c7] bg-white p-4 text-sm">
                      <input
                        type="checkbox"
                        className="mt-1 accent-[#a47628]"
                        checked={history.medicalSharingConsent}
                        onChange={(e) =>
                          setHistory({ ...history, medicalSharingConsent: e.target.checked })
                        }
                      />
                      <span>
                        I consent to sharing my medical information with authorized healthcare
                        professionals for assessment and treatment coordination.
                      </span>
                    </label>
                    <label className="flex items-start gap-3 rounded-xl border border-[#e0d6c7] bg-white p-4 text-sm">
                      <input
                        type="checkbox"
                        className="mt-1 accent-[#a47628]"
                        checked={history.accuracyConfirmed}
                        onChange={(e) =>
                          setHistory({ ...history, accuracyConfirmed: e.target.checked })
                        }
                      />
                      <span>
                        I confirm that the information provided is accurate to the best of my
                        knowledge.
                      </span>
                    </label>
                    <Field label="Typed signature (patient name)">
                      <input
                        className={inputClass}
                        value={history.signatureName}
                        onChange={(e) => setHistory({ ...history, signatureName: e.target.value })}
                        placeholder={account.fullName}
                      />
                    </Field>
                    <p className="text-xs text-[#817d75]">
                      Submission date: {new Date().toLocaleDateString()}
                    </p>
                  </div>
                </section>
              )}
              {error && (
                <p className="mt-5 rounded-xl bg-[#f5e7e2] p-3 text-sm text-[#855a4b]">{error}</p>
              )}
              <div className="mt-7 flex items-center justify-between">
                <button
                  disabled={busy || step === 0}
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  className="rounded-full border border-[#ded7cc] px-5 py-2.5 text-sm font-bold disabled:opacity-30"
                >
                  Back
                </button>
                {step === 0 && (
                  <button
                    disabled={busy}
                    onClick={startQuestionnaire}
                    className="rounded-full bg-[#302e2a] px-6 py-3 text-sm font-bold text-white disabled:opacity-50"
                  >
                    Continue
                  </button>
                )}
                {step > 0 && step < totalSteps - 1 && (
                  <button
                    onClick={() => setStep((s) => s + 1)}
                    className="rounded-full bg-[#302e2a] px-6 py-3 text-sm font-bold text-white"
                  >
                    Continue
                  </button>
                )}
                {step === totalSteps - 1 && (
                  <button
                    disabled={busy || !history.medicalSharingConsent || !history.accuracyConfirmed}
                    onClick={complete}
                    className="rounded-full bg-[#c69a4b] px-6 py-3 text-sm font-bold text-[#302e2a] disabled:opacity-50"
                  >
                    {busy ? 'Creating account…' : 'Complete signup'}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
