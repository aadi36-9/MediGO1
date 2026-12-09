import type { Access, CollectionConfig } from 'payload'

const isAdmin = (user: { collection?: string } | null | undefined) =>
  user?.collection === 'admins'

const ownAccount: Access = ({ req }) => {
  if (isAdmin(req.user)) return true
  if (req.user?.collection !== 'users') return false
  return { id: { equals: req.user.id } }
}

export const Users: CollectionConfig = {
  slug: 'users',
  labels: {
    singular: 'Patient',
    plural: 'Patients',
  },
  admin: {
    useAsTitle: 'email',
    group: 'Patient care',
    defaultColumns: ['email', 'fullName', 'questionnaireCompletedAt', 'createdAt'],
  },
  auth: {
    tokenExpiration: 60 * 60 * 24 * 7,
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
  },
  access: {
    admin: ({ req }) => isAdmin(req.user),
    create: () => false,
    delete: ({ req }) => isAdmin(req.user),
    read: ownAccount,
    update: ownAccount,
  },
  fields: [
    {
      name: 'fullName',
      type: 'text',
      required: true,
    },
    {
      name: 'dateOfBirth',
      type: 'date',
    },
    {
      name: 'sexAtBirth',
      type: 'select',
      options: [
        { label: 'Female', value: 'female' },
        { label: 'Male', value: 'male' },
        { label: 'Intersex', value: 'intersex' },
        { label: 'Prefer not to say', value: 'not_disclosed' },
      ],
    },
    {
      name: 'phone',
      type: 'text',
    },
    { name: 'nationality', type: 'text' },
    { name: 'countryOfResidence', type: 'text' },
    { name: 'preferredLanguage', type: 'text' },
    {
      name: 'emergencyContact',
      type: 'group',
      fields: [
        { name: 'name', type: 'text' },
        { name: 'phone', type: 'text' },
        { name: 'relationship', type: 'text' },
      ],
    },
    {
      name: 'medicalHistory',
      type: 'group',
      fields: [
        {
          name: 'bloodGroup',
          type: 'select',
          options: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'],
        },
        {
          name: 'diabetes',
          type: 'select',
          required: true,
          defaultValue: 'none',
          options: [
            { label: 'No diabetes', value: 'none' },
            { label: 'Type 1 diabetes', value: 'type_1' },
            { label: 'Type 2 diabetes', value: 'type_2' },
            { label: 'Gestational diabetes', value: 'gestational' },
            { label: 'Prediabetes', value: 'prediabetes' },
            { label: 'Other / unsure', value: 'other_or_unsure' },
          ],
        },
        {
          name: 'hypertension',
          type: 'select',
          required: true,
          defaultValue: 'none',
          options: [
            { label: 'No hypertension', value: 'none' },
            { label: 'Controlled with treatment', value: 'controlled' },
            { label: 'Not controlled / high BP', value: 'uncontrolled' },
            { label: 'Unsure', value: 'unsure' },
          ],
        },
        {
          name: 'heartConditions',
          type: 'select',
          hasMany: true,
          options: [
            { label: 'Coronary artery disease', value: 'coronary_artery_disease' },
            { label: 'Arrhythmia', value: 'arrhythmia' },
            { label: 'Heart failure', value: 'heart_failure' },
            { label: 'Heart valve disease', value: 'valve_disease' },
            { label: 'Congenital heart condition', value: 'congenital' },
            { label: 'Previous heart attack', value: 'previous_heart_attack' },
            { label: 'Other / unsure', value: 'other_or_unsure' },
          ],
        },
        {
          name: 'otherConditions',
          type: 'select',
          hasMany: true,
          options: [
            { label: 'Asthma or lung disease', value: 'respiratory' },
            { label: 'Kidney disease', value: 'kidney_disease' },
            { label: 'Liver disease', value: 'liver_disease' },
            { label: 'Stroke or TIA', value: 'stroke_tia' },
            { label: 'Blood clotting disorder', value: 'clotting_disorder' },
            { label: 'Cancer', value: 'cancer' },
            { label: 'Thyroid disorder', value: 'thyroid' },
            { label: 'Epilepsy or seizures', value: 'epilepsy' },
            { label: 'Arthritis or joint disorder', value: 'arthritis' },
            { label: 'Gastrointestinal disorder', value: 'gastrointestinal' },
            { label: 'Mental health condition', value: 'mental_health' },
            { label: 'Infectious disease', value: 'infectious_disease' },
            { label: 'None of these', value: 'none' },
          ],
        },
        {
          name: 'currentCondition',
          type: 'group',
          fields: [
            { name: 'primaryConcern', type: 'textarea', maxLength: 1000 },
            { name: 'symptoms', type: 'textarea', maxLength: 1500 },
            { name: 'symptomOnset', type: 'text' },
            { name: 'severity', type: 'select', options: ['mild', 'moderate', 'severe'] },
            { name: 'frequency', type: 'select', options: ['constant', 'occasional', 'varies'] },
            { name: 'recentlyWorsened', type: 'select', options: ['yes', 'no', 'unsure'] },
            { name: 'hasDiagnosis', type: 'select', options: ['yes', 'no', 'unsure'] },
            { name: 'diagnosis', type: 'text' },
            { name: 'diagnosisDate', type: 'date' },
            { name: 'diagnosingProvider', type: 'text' },
            { name: 'previousTreatment', type: 'textarea', maxLength: 1500 },
          ],
        },
        {
          name: 'conditionDetails',
          type: 'array',
          maxRows: 30,
          fields: [
            { name: 'condition', type: 'text', required: true },
            { name: 'diagnosisDate', type: 'date' },
            { name: 'treatment', type: 'textarea' },
          ],
        },
        {
          name: 'surgeries',
          type: 'array',
          maxRows: 20,
          fields: [
            { name: 'procedure', type: 'text', required: true },
            { name: 'date', type: 'date' },
            { name: 'year', type: 'number', min: 1900, max: 2100 },
            { name: 'hospital', type: 'text' },
            { name: 'complications', type: 'select', options: ['none', 'yes', 'unsure'] },
            { name: 'notes', type: 'textarea' },
          ],
        },
        {
          name: 'hospitalizations',
          type: 'array',
          maxRows: 20,
          fields: [
            { name: 'reason', type: 'text', required: true },
            { name: 'date', type: 'date' },
            { name: 'duration', type: 'text' },
            { name: 'hospital', type: 'text' },
          ],
        },
        { name: 'bloodTransfusion', type: 'select', options: ['yes', 'no', 'unsure'] },
        {
          name: 'allergies',
          type: 'array',
          maxRows: 30,
          fields: [
            { name: 'allergen', type: 'text', required: true },
            { name: 'category', type: 'select', options: ['medication', 'food', 'environmental', 'latex', 'insect', 'other'] },
            { name: 'reaction', type: 'text' },
            {
              name: 'severity',
              type: 'select',
              options: ['mild', 'moderate', 'severe', 'unknown'],
            },
          ],
        },
        { name: 'anaphylaxisHistory', type: 'select', options: ['yes', 'no', 'unsure'] },
        {
          name: 'medications',
          type: 'array',
          maxRows: 40,
          fields: [
            { name: 'name', type: 'text', required: true },
            { name: 'dose', type: 'text' },
            { name: 'frequency', type: 'text' },
          ],
        },
        { name: 'supplements', type: 'textarea', maxLength: 1000 },
        { name: 'recentlyStoppedMedications', type: 'textarea', maxLength: 1000 },
        { name: 'medicationSideEffects', type: 'textarea', maxLength: 1000 },
        {
          name: 'familyHistory',
          type: 'array',
          maxRows: 30,
          fields: [
            { name: 'condition', type: 'text', required: true },
            { name: 'relative', type: 'text' },
            { name: 'notes', type: 'textarea' },
          ],
        },
        {
          name: 'smokingStatus',
          type: 'select',
          options: ['never', 'former', 'current', 'not_disclosed'],
        },
        {
          name: 'lifestyle',
          type: 'group',
          fields: [
            { name: 'alcoholUse', type: 'select', options: ['never', 'occasional', 'regular', 'not_disclosed'] },
            { name: 'physicalActivity', type: 'select', options: ['yes', 'no', 'occasional'] },
            { name: 'diet', type: 'select', options: ['vegetarian', 'non_vegetarian', 'vegan', 'other'] },
            { name: 'sleepHours', type: 'number', min: 0, max: 24 },
            { name: 'sleepDifficulties', type: 'textarea', maxLength: 500 },
            { name: 'occupation', type: 'text' },
            { name: 'significantStress', type: 'select', options: ['yes', 'no', 'sometimes', 'not_disclosed'] },
          ],
        },
        {
          name: 'reproductiveHealth',
          type: 'group',
          fields: [
            { name: 'currentlyPregnant', type: 'select', options: ['yes', 'no', 'unsure', 'not_applicable'] },
            { name: 'previousPregnancies', type: 'number', min: 0, max: 30 },
            { name: 'lastMenstrualPeriod', type: 'date' },
            { name: 'knownConditions', type: 'textarea', maxLength: 1000 },
            { name: 'previousProcedures', type: 'textarea', maxLength: 1000 },
            { name: 'fertilityTreatment', type: 'select', options: ['yes', 'no', 'not_applicable'] },
          ],
        },
        {
          name: 'investigations',
          type: 'group',
          fields: [
            { name: 'recentTests', type: 'select', hasMany: true, options: ['blood_tests', 'xray', 'mri', 'ct', 'ultrasound', 'ecg_echo', 'biopsy', 'other'] },
            { name: 'testDetails', type: 'textarea', maxLength: 1000 },
            { name: 'hasMedicalReports', type: 'select', options: ['yes', 'no'] },
            { name: 'canProvideRecords', type: 'select', options: ['yes', 'no', 'partially'] },
          ],
        },
        {
          name: 'treatmentRequirements',
          type: 'group',
          fields: [
            { name: 'assistanceType', type: 'select', hasMany: true, options: ['consultation', 'diagnosis', 'surgery', 'medical_treatment', 'second_opinion', 'rehabilitation', 'preventive_care', 'other'] },
            { name: 'specialistConsulted', type: 'select', options: ['yes', 'no'] },
            { name: 'internationalTreatment', type: 'select', options: ['yes', 'no', 'unsure'] },
            { name: 'preferredCountry', type: 'text' },
            { name: 'preferredHospital', type: 'text' },
            { name: 'preferredDoctor', type: 'text' },
            { name: 'desiredStartDate', type: 'date' },
            { name: 'budgetAmount', type: 'number', min: 0 },
            { name: 'budgetCurrency', type: 'text', maxLength: 3 },
          ],
        },
        { name: 'physicalLimitations', type: 'textarea', maxLength: 1500 },
        {
          name: 'additionalNotes',
          type: 'textarea',
          maxLength: 2000,
        },
        { name: 'medicalSharingConsent', type: 'checkbox', defaultValue: false },
        { name: 'accuracyConfirmed', type: 'checkbox', defaultValue: false },
        { name: 'signatureName', type: 'text' },
        { name: 'signedAt', type: 'date' },
      ],
    },
    {
      name: 'questionnaireCompletedAt',
      type: 'date',
      access: {
        create: () => false,
        update: () => false,
      },
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
  ],
  versions: false,
}
