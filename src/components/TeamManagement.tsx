
import { useState } from 'react'
import { supabase } from '../lib/supabase'

type TeamMember = {
  id: string
  name: string
  role: string
  color: string
}

type Props = {
  workspaceId: string | null
  workspaceMembers: TeamMember[]
}

export default function TeamManagement({
  workspaceId,
  workspaceMembers,
}: Props) {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)

  const sendInvitation = async () => {
    setMessage('')
    setError(false)

    if (!email.trim()) {
      setError(true)
      setMessage('Please enter an email address.')
      return
    }

    if (!workspaceId) {
      setError(true)
      setMessage('Workspace not found. Please refresh the dashboard.')
      return
    }

    setLoading(true)

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession()

      if (sessionError) throw sessionError

      const token = sessionData.session?.access_token

      if (!token) {
        throw new Error('Your login session has expired. Please log in again.')
      }

      const apiUrl = import.meta.env.VITE_API_URL

      if (!apiUrl) {
        throw new Error('Backend API URL is not configured.')
      }

      const response = await fetch(`${apiUrl}/api/invitations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          workspaceId,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || 'Unable to send invitation.')
      }

      setMessage('Invitation email sent successfully!')
      setEmail('')
    } catch (err) {
      setError(true)
      setMessage(
        err instanceof Error ? err.message : 'Something went wrong.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h2 className="text-lg font-semibold text-white">
          Invite a team member
        </h2>

        <p className="mt-1 text-sm text-gray-400">
          Send an invitation to collaborate in your workspace.
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !loading) sendInvitation()
            }}
            placeholder="Enter teammate's email address"
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-violet-500"
          />

          <button
            onClick={sendInvitation}
            disabled={loading}
            className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Sending...' : 'Invite Member'}
          </button>
        </div>

        {message && (
          <p className={`mt-3 text-sm ${error ? 'text-red-400' : 'text-green-400'}`}>
            {message}
          </p>
        )}
      </div>

      <div>
        <h2 className="mb-4 text-lg font-semibold text-white">
          Workspace Members ({workspaceMembers.length})
        </h2>

        <div className="grid gap-3 sm:grid-cols-2">
          {workspaceMembers.map((member) => (
            <div
              key={member.id}
              className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4"
            >
              <div
                className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold text-white"
                style={{ backgroundColor: member.color || '#7c3aed' }}
              >
                {member.name
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>

              <div className="min-w-0">
                <p className="truncate font-medium text-white">
                  {member.name}
                </p>
                <p className="text-sm capitalize text-gray-400">
                  {member.role}
                </p>
              </div>
            </div>
          ))}

          {workspaceMembers.length === 0 && (
            <p className="text-sm text-gray-400">
              No workspace members found.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
