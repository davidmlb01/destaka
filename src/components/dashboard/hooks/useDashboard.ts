import useSWR from 'swr'
import { useState, useCallback, useMemo } from 'react'
import { fetcher } from '@/lib/swr/fetcher'
import type { CategoryScore } from '@/lib/gmb/scorer'

interface DashboardData {
  profile: { id: string; name: string; address: string; score: number; last_synced_at: string | null }
  diagnostic: (Record<string, number> & { id?: string; issues: Array<{ field: string; severity: string; message: string; impact: number }> }) | null
  scoreHistory: Array<{ score_total: number; created_at: string }>
  recentActions: Array<{ id: string; type: string; status: string; created_at: string }>
  metrics: { viewsSearch: number; viewsMaps: number; clicksWebsite: number; clicksCall: number; clicksDirections: number; period: string; deltas?: { viewsSearch: number | null; viewsMaps: number | null; clicksWebsite: number | null; clicksCall: number | null } }
  nextActions: Array<{ field: string; message: string; impact: number; severity: string }>
  weeklySummary: { posts_published: number; reviews_replied: number; score_delta: number } | null
  specialty: string | null
}

// Mapeia campos de audit_report para cada categoria do scorer
const FIELD_MAP: Record<string, string[]> = {
  info: ['name', 'phone', 'address', 'hours', 'website', 'category', 'description', 'attributes', 'categories', 'fotos'],
  photos: ['geo', 'location', 'region'],
  reviews: ['reviews_count', 'rating', 'reply_rate', 'review_response'],
  posts: ['keywords', 'impressions', 'visibility'],
  services: ['posts', 'post_recency', 'services_count', 'services_desc'],
}

// Categorias alinhadas com o scorer unificado (score-calculator.ts)
// gmb_completude (40) | reputacao (25) | alcance_geo (15) | keywords (15) | conteudo (10)
const CATEGORY_META = [
  { key: 'info', label: 'Completude do Perfil', max: 40, scoreField: 'score_info_basica' },
  { key: 'reviews', label: 'Avaliações', max: 25, scoreField: 'score_avaliacoes' },
  { key: 'photos', label: 'Alcance Geográfico', max: 15, scoreField: 'score_fotos' },
  { key: 'posts', label: 'Palavras-chave', max: 15, scoreField: 'score_posts' },
  { key: 'services', label: 'Conteúdo / Posts', max: 10, scoreField: 'score_servicos' },
]

export type { DashboardData }

export function useDashboard(fallbackData?: DashboardData) {
  const { data, error, isLoading, mutate } = useSWR<DashboardData>('/api/dashboard', fetcher, {
    fallbackData,
    revalidateOnFocus: false,
    revalidateOnMount: !fallbackData,
  })
  const [syncing, setSyncing] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)

  const diagnosticId = data?.diagnostic?.id ?? ''

  const categories = useMemo<CategoryScore[]>(() => CATEGORY_META.map((m) => {
    const score = data?.diagnostic ? ((data.diagnostic[m.scoreField] as number) ?? 0) : 0
    const issues = !data?.diagnostic
      ? []
      : (data.diagnostic.issues ?? [])
          .filter((i) => FIELD_MAP[m.key]?.includes(i.field))
          .map((i) => ({ ...i, severity: i.severity as 'critical' | 'warning' | 'info' }))
    return {
      name: m.key,
      label: m.label,
      score,
      maxScore: m.max,
      percentage: Math.round((score / m.max) * 100),
      issues,
    }
  }), [data?.diagnostic])

  const lastSync = data?.profile.last_synced_at
    ? new Date(data.profile.last_synced_at).toLocaleString('pt-BR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'nunca'

  const handleSync = useCallback(async () => {
    if (!data || syncing) return
    setSyncing(true)
    setSyncError(null)
    try {
      const res = await fetch('/api/gbp/import', {
        method: 'POST',
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({})) as { error?: string }
        throw new Error(body.error ?? 'Erro ao sincronizar')
      }
      await mutate()
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : 'Erro ao sincronizar')
    } finally {
      setSyncing(false)
    }
  }, [data, syncing, mutate])

  return {
    data,
    error,
    isLoading,
    mutate,
    syncing,
    syncError,
    diagnosticId,
    categories,
    lastSync,
    handleSync,
  }
}
