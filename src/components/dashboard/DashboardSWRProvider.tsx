'use client'

import { SWRConfig } from 'swr'

interface Props {
  orgId: string
  children: React.ReactNode
}

/**
 * Isola o cache SWR por organização.
 * Quando o orgId muda (ex: admin view-as troca de cliente),
 * React desmonta e remonta o provider com um Map vazio,
 * garantindo que dados de um cliente NUNCA vazem para outro.
 */
export function DashboardSWRProvider({ orgId, children }: Props) {
  return (
    <SWRConfig value={{ provider: () => new Map() }} key={orgId}>
      {children}
    </SWRConfig>
  )
}
