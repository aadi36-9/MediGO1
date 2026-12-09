import config from '@payload-config'
import { getPayload } from 'payload'
import { appAuth } from '@/lib/app-auth'
import { isEmail, normalizeEmail, sendWelcomeEmail } from '@/lib/email'

const diabetesValues = [
  'none',
  'type_1',
  'type_2',
  'gestational',
  'prediabetes',
  'other_or_unsure',
] as const
const hypertensionValues = ['none', 'controlled', 'uncontrolled', 'unsure'] as const
const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'] as const
const sexValues = ['female', 'male', 'intersex', 'not_disclosed'] as const
const smokingValues = ['never', 'former', 'current', 'not_disclosed'] as const
const heartValues = [
  'coronary_artery_disease',
  'arrhythmia',
  'heart_failure',
  'valve_disease',
  'congenital',
  'previous_heart_attack',
  'other_or_unsure',
] as const
const conditionValues = [
  'respiratory',
  'kidney_disease',
  'liver_disease',
  'stroke_tia',
  'clotting_disorder',
  'cancer',
  'thyroid',
  'epilepsy',
  'arthritis',
  'gastrointestinal',
  'mental_health',
  'infectious_disease',
  'none',
] as const
const yesNoUnsure = ['yes', 'no', 'unsure'] as const
const currentSeverity = ['mild', 'moderate', 'severe'] as const
const symptomFrequency = ['constant', 'occasional', 'varies'] as const
const allergyCategories = [
  'medication',
  'food',
  'environmental',
  'latex',
  'insect',
  'other',
] as const
const alcoholValues = ['never', 'occasional', 'regular', 'not_disclosed'] as const
const activityValues = ['yes', 'no', 'occasional'] as const
const dietValues = ['vegetarian', 'non_vegetarian', 'vegan', 'other'] as const
const stressValues = ['yes', 'no', 'sometimes', 'not_disclosed'] as const
const pregnancyValues = ['yes', 'no', 'unsure', 'not_applicable'] as const
const fertilityValues = ['yes', 'no', 'not_applicable'] as const
const testValues = [
  'blood_tests',
  'xray',
  'mri',
  'ct',
  'ultrasound',
  'ecg_echo',
  'biopsy',
  'other',
] as const
const provideValues = ['yes', 'no', 'partially'] as const
const assistanceValues = [
  'consultation',
  'diagnosis',
  'surgery',
  'medical_treatment',
  'second_opinion',
  'rehabilitation',
  'preventive_care',
  'other',
] as const

const text = (value: unknown, max = 250) =>
  typeof value === 'string' ? value.trim().slice(0, max) : ''

const allowed = <T extends string>(value: unknown, values: readonly T[], fallback: T): T =>
  typeof value === 'string' && values.includes(value as T) ? (value as T) : fallback

const allowedMany = <T extends string>(value: unknown, values: readonly T[]): T[] =>
  Array.isArray(value)
    ? [
        ...new Set(
          value.filter((item): item is T => typeof item === 'string' && values.includes(item as T)),
        ),
      ]
    : []

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const email = normalizeEmail(body?.email)
  const password = typeof body?.password === 'string' ? body.password : ''
  const fullName = text(body?.fullName, 120)
  const history = body?.medicalHistory

  if (
    !isEmail(email) ||
    password.length < 8 ||
    !fullName ||
    !history ||
    history.medicalSharingConsent !== true ||
    history.accuracyConfirmed !== true ||
    !text(history.signatureName, 120)
  ) {
    return Response.json(
      { ok: false, error: 'Complete all required account fields.' },
      { status: 400 },
    )
  }

  const payload = await getPayload({ config })

  const surgeries = Array.isArray(history.surgeries)
    ? history.surgeries
        .slice(0, 20)
        .map((item: Record<string, unknown>) => ({
          procedure: text(item.procedure, 160),
          date: text(item.date, 10) || undefined,
          year: Number.isInteger(Number(item.year)) ? Number(item.year) : undefined,
          hospital: text(item.hospital, 180),
          complications: allowed(item.complications, ['none', 'yes', 'unsure'] as const, 'unsure'),
          notes: text(item.notes, 500),
        }))
        .filter((item: { procedure: string }) => item.procedure)
    : []

  const allergies = Array.isArray(history.allergies)
    ? history.allergies
        .slice(0, 30)
        .map((item: Record<string, unknown>) => ({
          allergen: text(item.allergen, 120),
          category: allowed(item.category, allergyCategories, 'other'),
          reaction: text(item.reaction, 160),
          severity: allowed(
            item.severity,
            ['mild', 'moderate', 'severe', 'unknown'] as const,
            'unknown',
          ),
        }))
        .filter((item: { allergen: string }) => item.allergen)
    : []

  const conditionDetails = Array.isArray(history.conditionDetails)
    ? history.conditionDetails
        .slice(0, 30)
        .map((item: Record<string, unknown>) => ({
          condition: text(item.condition, 180),
          diagnosisDate: text(item.diagnosisDate, 10) || undefined,
          treatment: text(item.treatment, 1000),
        }))
        .filter((item: { condition: string }) => item.condition)
    : []

  const hospitalizations = Array.isArray(history.hospitalizations)
    ? history.hospitalizations
        .slice(0, 20)
        .map((item: Record<string, unknown>) => ({
          reason: text(item.reason, 180),
          date: text(item.date, 10) || undefined,
          duration: text(item.duration, 100),
          hospital: text(item.hospital, 180),
        }))
        .filter((item: { reason: string }) => item.reason)
    : []

  const familyHistory = Array.isArray(history.familyHistory)
    ? history.familyHistory
        .slice(0, 30)
        .map((item: Record<string, unknown>) => ({
          condition: text(item.condition, 160),
          relative: text(item.relative, 160),
          notes: text(item.notes, 500),
        }))
        .filter((item: { condition: string }) => item.condition)
    : []

  const current = history.currentCondition ?? {}
  const lifestyle = history.lifestyle ?? {}
  const reproductive = history.reproductiveHealth ?? {}
  const investigations = history.investigations ?? {}
  const treatment = history.treatmentRequirements ?? {}

  const medications = Array.isArray(history.medications)
    ? history.medications
        .slice(0, 40)
        .map((item: Record<string, unknown>) => ({
          name: text(item.name, 120),
          dose: text(item.dose, 80),
          frequency: text(item.frequency, 80),
        }))
        .filter((item: { name: string }) => item.name)
    : []

  try {
    await payload.create({
      collection: 'users',
      overrideAccess: true,
      data: {
        email,
        password,
        fullName,
        dateOfBirth: text(body?.dateOfBirth, 10) || undefined,
        sexAtBirth: allowed(body?.sexAtBirth, sexValues, 'not_disclosed'),
        phone: text(body?.phone, 30),
        nationality: text(body?.nationality, 100),
        countryOfResidence: text(body?.countryOfResidence, 100),
        preferredLanguage: text(body?.preferredLanguage, 80),
        emergencyContact: {
          name: text(body?.emergencyContactName, 120),
          phone: text(body?.emergencyContactPhone, 40),
          relationship: text(body?.emergencyContactRelationship, 80),
        },
        questionnaireCompletedAt: new Date().toISOString(),
        medicalHistory: {
          bloodGroup: allowed(history.bloodGroup, bloodGroups, 'Unknown'),
          diabetes: allowed(history.diabetes, diabetesValues, 'none'),
          hypertension: allowed(history.hypertension, hypertensionValues, 'none'),
          heartConditions: allowedMany(history.heartConditions, heartValues),
          otherConditions: allowedMany(history.otherConditions, conditionValues),
          currentCondition: {
            primaryConcern: text(current.primaryConcern, 1000),
            symptoms: text(current.symptoms, 1500),
            symptomOnset: text(current.symptomOnset, 150),
            severity: allowed(current.severity, currentSeverity, 'mild'),
            frequency: allowed(current.frequency, symptomFrequency, 'occasional'),
            recentlyWorsened: allowed(current.recentlyWorsened, yesNoUnsure, 'no'),
            hasDiagnosis: allowed(current.hasDiagnosis, yesNoUnsure, 'no'),
            diagnosis: text(current.diagnosis, 250),
            diagnosisDate: text(current.diagnosisDate, 10) || undefined,
            diagnosingProvider: text(current.diagnosingProvider, 250),
            previousTreatment: text(current.previousTreatment, 1500),
          },
          conditionDetails,
          surgeries,
          hospitalizations,
          bloodTransfusion: allowed(history.bloodTransfusion, yesNoUnsure, 'no'),
          allergies,
          anaphylaxisHistory: allowed(history.anaphylaxisHistory, yesNoUnsure, 'no'),
          medications,
          supplements: text(history.supplements, 1000),
          recentlyStoppedMedications: text(history.recentlyStoppedMedications, 1000),
          medicationSideEffects: text(history.medicationSideEffects, 1000),
          familyHistory,
          smokingStatus: allowed(history.smokingStatus, smokingValues, 'not_disclosed'),
          lifestyle: {
            alcoholUse: allowed(lifestyle.alcoholUse, alcoholValues, 'not_disclosed'),
            physicalActivity: allowed(lifestyle.physicalActivity, activityValues, 'occasional'),
            diet: allowed(lifestyle.diet, dietValues, 'other'),
            sleepHours: Number.isFinite(Number(lifestyle.sleepHours))
              ? Number(lifestyle.sleepHours)
              : undefined,
            sleepDifficulties: text(lifestyle.sleepDifficulties, 500),
            occupation: text(lifestyle.occupation, 180),
            significantStress: allowed(lifestyle.significantStress, stressValues, 'not_disclosed'),
          },
          reproductiveHealth: {
            currentlyPregnant: allowed(
              reproductive.currentlyPregnant,
              pregnancyValues,
              'not_applicable',
            ),
            previousPregnancies: Number.isInteger(Number(reproductive.previousPregnancies))
              ? Number(reproductive.previousPregnancies)
              : undefined,
            lastMenstrualPeriod: text(reproductive.lastMenstrualPeriod, 10) || undefined,
            knownConditions: text(reproductive.knownConditions, 1000),
            previousProcedures: text(reproductive.previousProcedures, 1000),
            fertilityTreatment: allowed(
              reproductive.fertilityTreatment,
              fertilityValues,
              'not_applicable',
            ),
          },
          investigations: {
            recentTests: allowedMany(investigations.recentTests, testValues),
            testDetails: text(investigations.testDetails, 1000),
            hasMedicalReports: allowed(
              investigations.hasMedicalReports,
              ['yes', 'no'] as const,
              'no',
            ),
            canProvideRecords: allowed(investigations.canProvideRecords, provideValues, 'no'),
          },
          treatmentRequirements: {
            assistanceType: allowedMany(treatment.assistanceType, assistanceValues),
            specialistConsulted: allowed(
              treatment.specialistConsulted,
              ['yes', 'no'] as const,
              'no',
            ),
            internationalTreatment: allowed(
              treatment.internationalTreatment,
              yesNoUnsure,
              'unsure',
            ),
            preferredCountry: text(treatment.preferredCountry, 120),
            preferredHospital: text(treatment.preferredHospital, 180),
            preferredDoctor: text(treatment.preferredDoctor, 180),
            desiredStartDate: text(treatment.desiredStartDate, 10) || undefined,
            budgetAmount: Number.isFinite(Number(treatment.budgetAmount))
              ? Number(treatment.budgetAmount)
              : undefined,
            budgetCurrency: text(treatment.budgetCurrency, 3).toUpperCase(),
          },
          physicalLimitations: text(history.physicalLimitations, 1500),
          additionalNotes: text(history.additionalNotes, 2000),
          medicalSharingConsent: true,
          accuracyConfirmed: true,
          signatureName: text(history.signatureName, 120),
          signedAt: new Date().toISOString(),
        },
      },
    })

    await appAuth.login(email, password)
    await sendWelcomeEmail(email, fullName).catch(() => undefined)
    return Response.json({ ok: true })
  } catch {
    return Response.json(
      {
        ok: false,
        error: 'We could not create your account. The email may already be registered.',
      },
      { status: 400 },
    )
  }
}
