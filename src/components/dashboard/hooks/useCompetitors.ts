import useSWR from 'swr'
import { useState } from 'react'
import { fetcher } from '@/lib/swr/fetcher'
import { apiFetch } from '@/lib/api/client'
import type { Competitor } from '@/lib/gmb/competitors'

interface Profile {
  id: string
  name: string
  avg_rating: number | null
  review_count: number | null
}

interface CompetitorsData {
  profile: Profile
  competitors: Competitor[]
}

export function useCompetitors() {
  const { data, error, isLoading } = useSWR<CompetitorsData>('/api/competitors', fetcher)
  const [discovering, setDiscovering] = useState(false)
  const [msg, setMsg] = useState('')
  const [msgType, setMsgType] = useState<'success' | 'error'>('success')

  async function handleDiscover() {
    setDiscovering(true)
    setMsg('')
    const { data: json, error } = await apiFetch<{ status: string }>(
      '/api/competitors/discover',
      {
        method: 'POST',
      },
    )
    if (error || !json) {
      setMsg(error ?? 'Erro ao buscar concorrentes. Tente novamente.')
      setMsgType('error')
      setDiscovering(false)
      return
    }
    setMsg('Buscando concorrentes... Os resultados aparecem em alguns minutos.')
    setMsgType('success')
    setDiscovering(false)
  }

  return {
    data,
    error,
    isLoading,
    discovering,
    msg,
    msgType,
    handleDiscover,
  }
}
