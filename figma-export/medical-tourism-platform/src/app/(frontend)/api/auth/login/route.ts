import { appAuth } from '@/lib/app-auth'
import { normalizeEmail } from '@/lib/email'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const email = normalizeEmail(body?.email)
  const password = typeof body?.password === 'string' ? body.password : ''

  try {
    const user = await appAuth.login(email, password)
    const history = user.medicalHistory
    return Response.json({
      ok: true,
      user: {
        name: user.fullName,
        email: user.email,
        bloodGroup: history?.bloodGroup ?? 'Unknown',
        allergies: (history?.allergies ?? []).map((item) => item.allergen),
        conditions: [
          history?.diabetes && history.diabetes !== 'none'
            ? history.diabetes.replaceAll('_', ' ')
            : '',
          history?.hypertension && history.hypertension !== 'none'
            ? `hypertension (${history.hypertension})`
            : '',
          ...(history?.heartConditions ?? []).map((item) => item.replaceAll('_', ' ')),
          ...(history?.otherConditions ?? [])
            .filter((item) => item !== 'none')
            .map((item) => item.replaceAll('_', ' ')),
        ].filter(Boolean),
        medications: (history?.medications ?? []).map((item) => item.name),
      },
    })
  } catch {
    return Response.json({ ok: false, error: 'Email or password is incorrect.' }, { status: 401 })
  }
}
