function cleanEnvValue(raw: string | undefined): string {
  if (!raw) return ''
  return raw.trim().replace(/^["']+|["']+$/g, '').trim()
}

export function getSupabaseEnv() {
  const url = cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL)
  const key =
    cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ||
    cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)

  const missing: string[] = []
  if (!url) missing.push('NEXT_PUBLIC_SUPABASE_URL')
  if (!key) missing.push('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY')

  let validUrl = false
  if (url) {
    try {
      const parsed = new URL(url)
      validUrl = parsed.protocol === 'http:' || parsed.protocol === 'https:'
    } catch {
      validUrl = false
    }
  }

  return {
    url,
    key,
    isConfigured: missing.length === 0 && validUrl,
    missing,
    invalidUrl: Boolean(url) && !validUrl,
  }
}
