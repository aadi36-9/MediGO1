import type { Access, CollectionConfig } from 'payload'

const adminsOnly: Access = ({ req }) => req.user?.collection === 'admins'

export const EmailVerifications: CollectionConfig = {
  slug: 'email-verifications',
  admin: {
    hidden: true,
    useAsTitle: 'email',
  },
  access: {
    create: () => false,
    delete: adminsOnly,
    read: adminsOnly,
    update: () => false,
  },
  fields: [
    { name: 'email', type: 'email', required: true, unique: true, index: true },
    { name: 'codeHash', type: 'text', required: true, access: { read: () => false } },
    { name: 'salt', type: 'text', required: true, access: { read: () => false } },
    { name: 'expiresAt', type: 'date', required: true },
    { name: 'attempts', type: 'number', required: true, defaultValue: 0, min: 0, max: 5 },
    { name: 'verifiedAt', type: 'date' },
    {
      name: 'onboardingTokenHash',
      type: 'text',
      access: { read: () => false },
    },
  ],
  timestamps: true,
  versions: false,
}
