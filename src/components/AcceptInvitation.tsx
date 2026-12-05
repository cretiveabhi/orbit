
import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, CheckCircle2, Orbit, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'

type InvitationSession = {
  id: string
  email: string
  accessToken: string
}

export default function AcceptInvitation() {
  const [session, setSession] = useState<InvitationSession | null>(null)
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    let active = true

    const loadSession = async () => {
      const { data, error: sessionError } = await supabase.auth.getSession()

      if (!active) return

      if (sessionError || !data.session?.user.email) {
        setError(
          'Your invitation link could not be verified. Please open the latest invitation email and click its link again.'
        )
        setLoading(false)
        return
      }

      setSession({
        id: data.session.user.id,
        email: data.session.user.email,
        accessToken: data.session.access_token,
      })
      setLoading(false)
    }

    loadSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!active || !newSession?.user.email) return

      setSession({
        id: newSession.user.id,
        email: newSession.user.email,
        accessToken: newSession.access_token,
      })
      setError('')
      setLoading(false)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const handleAccept = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!session) {
      setError('Your invitation session has expired. Open the invitation email again.')
      return
    }

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.')
      return
    }

    if (password.length < 6) {
      setError('Your password must contain at least 6 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    setSubmitting(true)

    try {
      // Set the password only after Supabase has verified the invitation link.
      const { data: updatedUser, error: passwordError } =
        await supabase.auth.updateUser({
          password,
          data: { full_name: fullName.trim(), name: fullName.trim() },
        })

      if (passwordError) throw passwordError

      const {
        data: { session: refreshedSession },
      } = await supabase.auth.getSession()

      const accessToken = refreshedSession?.access_token ?? session.accessToken

      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/invitations/accept`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ fullName: fullName.trim() }),
        }
      )

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Unable to accept this invitation.')
      }

      // Keep the profile table in sync with the authenticated user's name.
      await supabase
        .from('profiles')
        .update({ full_name: fullName.trim() })
        .eq('id', updatedUser.user.id)

      setSuccess(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const inputStyle = {
    width: '100%',
    boxSizing: 'border-box' as const,
    padding: '13px 14px',
    border: '1px solid rgba(167,139,250,.25)',
    borderRadius: 10,
    background: '#0c0b14',
    color: '#f8f7ff',
    fontSize: 14,
    outline: 'none',
  }

  if (loading) {
    return (
      <main style={pageStyle}>
        <p style={{ color: '#d8d5e7' }}>Verifying your invitation...</p>
      </main>
    )
  }

  return (
    <main style={pageStyle}>
      <section style={cardStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={logoStyle}>
            <Orbit size={23} />
          </div>
          <span style={{ fontSize: 25, fontWeight: 750, letterSpacing: '-1px' }}>
            orbit
          </span>
        </div>

        {success ? (
          <>
            <CheckCircle2 size={42} color="#86efac" style={{ marginTop: 30 }} />
            <h1 style={headingStyle}>You're in. Welcome to Orbit!</h1>
            <p style={descriptionStyle}>
              Your invitation has been accepted. Your account is ready.
            </p>
            <button
              onClick={() => window.location.assign('/')}
              style={buttonStyle}
            >
              Open my workspace <ArrowRight size={17} />
            </button>
          </>
        ) : (
          <>
            <div style={{ marginTop: 30, display: 'flex', alignItems: 'center', gap: 8, color: '#c4b5fd', fontSize: 13 }}>
              <ShieldCheck size={17} />
              Secure workspace invitation
            </div>

            <h1 style={headingStyle}>Join your team</h1>
            <p style={descriptionStyle}>
              Set up your Orbit account to accept the invitation and join your
              teammate's workspace.
            </p>

            <form onSubmit={handleAccept} style={{ display: 'grid', gap: 13 }}>
              <label style={labelStyle}>Invited email</label>
              <input
                value={session?.email ?? ''}
                readOnly
                style={{ ...inputStyle, opacity: 0.75 }}
              />

              <label style={labelStyle}>Your full name</label>
              <input
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Enter your full name"
                autoComplete="name"
                minLength={2}
                required
                style={inputStyle}
              />

              <label style={labelStyle}>Create password</label>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 6 characters"
                autoComplete="new-password"
                minLength={6}
                required
                style={inputStyle}
              />

              <label style={labelStyle}>Confirm password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Enter your password again"
                autoComplete="new-password"
                minLength={6}
                required
                style={inputStyle}
              />

              {error && (
                <p role="alert" style={{ color: '#fda4af', fontSize: 13, lineHeight: 1.5 }}>
                  {error}
                </p>
              )}

              <button type="submit" disabled={submitting} style={buttonStyle}>
                {submitting ? 'Accepting invitation...' : 'Accept invitation & join'}
                <ArrowRight size={17} />
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  )
}

const pageStyle = {
  minHeight: '100vh',
  display: 'grid',
  placeItems: 'center',
  padding: 20,
  boxSizing: 'border-box' as const,
  background: 'radial-gradient(circle at top, #211735, #09090f 60%)',
  color: '#f8f7ff',
  fontFamily: 'inherit',
}

const cardStyle = {
  width: 'min(100%, 440px)',
  padding: 32,
  boxSizing: 'border-box' as const,
  border: '1px solid rgba(167,139,250,.28)',
  borderRadius: 22,
  background: 'linear-gradient(145deg, #171323, #0c0b14)',
  boxShadow: '0 25px 90px rgba(0,0,0,.45)',
}

const logoStyle = {
  width: 38,
  height: 38,
  display: 'grid',
  placeItems: 'center',
  borderRadius: 12,
  color: '#c4b5fd',
  background: 'rgba(167,139,250,.15)',
}

const headingStyle = {
  margin: '18px 0 8px',
  fontSize: 27,
  letterSpacing: '-.7px',
}

const descriptionStyle = {
  margin: '0 0 23px',
  color: '#aaa3bd',
  fontSize: 14,
  lineHeight: 1.65,
}

const labelStyle = {
  color: '#d8d5e7',
  fontSize: 13,
  marginBottom: -7,
}

const buttonStyle = {
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 9,
  marginTop: 8,
  padding: '13px 16px',
  border: 0,
  borderRadius: 10,
  background: 'linear-gradient(110deg, #8b5cf6, #6d5dfc)',
  color: '#fff',
  fontSize: 14,
  fontWeight: 650,
  cursor: 'pointer',
  opacity: 1,
}
