'use client'

import type { Review, ReviewFilter } from '@/lib/gmb/reviews'
import { ReviewsSkeleton } from './Skeletons'
import { formatDateShort } from '@/lib/utils/format-date'
import { Spinner } from '@/components/ui/Spinner'
import { PinIcon } from '@/components/ui/PinIcon'
import { useReviews } from './hooks/useReviews'
import { useReplyModal } from './hooks/useReplyModal'

function StarRow({ rating }: { rating: number }) {
  return (
    <span style={{ color: '#FBBF24', fontSize: 13, letterSpacing: 1 }}>
      {'★'.repeat(rating)}{'☆'.repeat(5 - rating)}
    </span>
  )
}

const FILTER_LABELS: Record<ReviewFilter, string> = {
  all: 'Todas',
  pending: 'Sem resposta',
  negative: 'Negativas (1-3)',
  pending_approval: 'Aguardando aprovação',
}

export function ReviewsContent() {
  const {
    data,
    error,
    isLoading,
    mutate,
    filter,
    page,
    totalPages,
    changeFilter,
    changePage,
  } = useReviews()

  const {
    modal,
    openReplyModal,
    closeModal,
    setDraft,
    generateReply,
    publishReply,
    ignoreReview,
  } = useReplyModal(() => mutate())

  if (error) return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <p className="text-[15px] mb-4" style={{ color: 'var(--text-secondary)' }}>Não foi possível carregar. Tente novamente.</p>
      <button onClick={() => mutate()} className="text-[14px] font-medium px-4 py-2 rounded-lg" style={{ background: 'var(--accent)', color: '#fff' }}>
        Tentar novamente
      </button>
    </div>
  )

  return (
    <div className="flex flex-col gap-5">
      {/* Status de avaliações */}
      {data && data.noResponseCount > 0 ? (
        <div
          className="rounded-xl px-4 py-3 flex items-center gap-3"
          style={{ background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.2)' }}
        >
          <PinIcon size={18} />
          <p className="text-sm font-medium" style={{ color: 'var(--warning)' }}>
            {data.noResponseCount} {data.noResponseCount === 1 ? 'avaliação aguardando' : 'avaliações aguardando'} resposta. Responder rápido melhora seu ranking.
          </p>
        </div>
      ) : data && data.reviews.length > 0 ? (
        <div
          className="rounded-xl px-4 py-3 flex items-center gap-3"
          style={{ background: 'rgba(74,222,128,0.06)', border: '1px solid rgba(74,222,128,0.15)' }}
        >
          <PinIcon size={18} />
          <p className="text-sm" style={{ color: 'var(--success)' }}>
            Todas as avaliações estão respondidas. O Destaka monitora novas avaliações automaticamente.
          </p>
        </div>
      ) : null}

      {/* Filtros */}
      <div className="flex gap-2 flex-wrap">
        {(Object.keys(FILTER_LABELS) as ReviewFilter[]).map(f => (
          <button
            key={f}
            onClick={() => changeFilter(f)}
            className="px-4 py-2.5 rounded-lg text-xs font-medium transition-all"
            style={{
              background: filter === f ? 'rgba(14,165,233,0.2)' : 'rgba(255,255,255,0.06)',
              color: filter === f ? 'var(--accent-bright)' : 'rgba(255,255,255,0.5)',
              border: filter === f ? '1px solid rgba(14,165,233,0.3)' : '1px solid transparent',
            }}
          >
            {FILTER_LABELS[f]}
            {f === 'pending' && data && data.noResponseCount > 0 && (
              <span
                className="ml-1 text-xs font-bold"
                style={{ color: 'var(--accent-bright)', fontSize: 10 }}
              >
                {data.noResponseCount}
              </span>
            )}
            {f === 'negative' && data && data.negativeCount > 0 && (
              <span
                className="ml-1 text-xs font-bold"
                style={{ color: 'var(--accent-bright)', fontSize: 10 }}
              >
                {data.negativeCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Lista */}
      {isLoading ? (
        <ReviewsSkeleton />
      ) : !data?.reviews.length ? (
        <div
          className="rounded-2xl flex items-center justify-center py-16"
          style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.06)' }}
        >
          <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>
            Nenhuma avaliação encontrada para este filtro.
          </p>
        </div>
      ) : filter === 'all' ? (
        <ReviewsSectioned
          reviews={data.reviews}
          openReplyModal={openReplyModal}
          ignoreReview={ignoreReview}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {data.reviews.map(review => (
            <ReviewCard
              key={review.id}
              review={review}
              openReplyModal={openReplyModal}
              ignoreReview={ignoreReview}
            />
          ))}
        </div>
      )}

      {/* Paginação */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            onClick={() => changePage(page - 1)}
            disabled={page === 1}
            className="px-3 py-1.5 rounded-lg text-xs font-medium"
            style={{
              background: 'rgba(255,255,255,0.06)',
              color: page === 1 ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.5)',
            }}
          >
            ← Anterior
          </button>
          <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
            {page} / {totalPages}
          </span>
          <button
            onClick={() => changePage(page + 1)}
            disabled={page === totalPages}
            className="px-3 py-1.5 rounded-lg text-xs font-medium"
            style={{
              background: 'rgba(255,255,255,0.06)',
              color: page === totalPages ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.5)',
            }}
          >
            Próxima →
          </button>
        </div>
      )}

      {/* Modal de resposta */}
      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}
          onClick={closeModal}
        >
          <div
            className="w-full max-w-lg rounded-2xl p-6"
            style={{ background: 'var(--modal-bg)', border: '1px solid var(--border-card)' }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header modal */}
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="font-display font-bold text-white mb-0.5">{modal.review.author}</p>
                <div className="flex items-center gap-2">
                  <StarRow rating={modal.review.rating} />
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {formatDateShort(modal.review.review_date)}
                  </span>
                </div>
              </div>
              <button
            onClick={closeModal}
            className="transition-colors"
            style={{ color: 'var(--text-tertiary)', fontSize: 18 }}
            aria-label="Fechar"
          >✕</button>
            </div>

            {/* Texto da avaliação */}
            {modal.review.text && (
              <div
                className="rounded-xl px-4 py-3 mb-4"
                style={{ background: 'rgba(255,255,255,0.04)' }}
              >
                <p className="text-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  &ldquo;{modal.review.text}&rdquo;
                </p>
              </div>
            )}

            {/* Editor de resposta */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>
                  Sua resposta
                </label>
                <button
                  onClick={generateReply}
                  disabled={modal.generating}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium"
                  style={{
                    background: modal.generating ? 'rgba(255,255,255,0.06)' : 'rgba(14,165,233,0.15)',
                    color: modal.generating ? 'rgba(255,255,255,0.3)' : 'var(--accent-bright)',
                    border: '1px solid rgba(14,165,233,0.2)',
                  }}
                >
                  {modal.generating ? (
                    <>
                      <Spinner size="sm" />
                      Gerando...
                    </>
                  ) : (
                    <><PinIcon size={12} color="var(--accent-bright)" bg="transparent" /> Sugerir resposta</>
                  )}
                </button>
              </div>
              <textarea
                value={modal.draft}
                onChange={e => setDraft(e.target.value)}
                rows={4}
                maxLength={4096}
                className="w-full rounded-xl px-4 py-3 text-sm resize-none"
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: 'white',
                  outline: 'none',
                }}
                placeholder="Escreva sua resposta ou clique em 'Sugerir resposta'..."
              />
              <p className="text-xs mt-1 text-right" style={{ color: 'var(--text-muted)' }}>
                {modal.draft.length}/4096
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={closeModal}
                className="flex-1 rounded-xl py-2.5 text-sm font-medium"
                style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-tertiary)' }}
              >
                Cancelar
              </button>
              <button
                onClick={publishReply}
                disabled={!modal.draft.trim() || modal.publishing}
                className="flex-1 rounded-xl py-2.5 text-sm font-bold"
                style={{
                  background: modal.draft.trim() && !modal.publishing
                    ? 'rgba(74,222,128,0.15)'
                    : 'rgba(255,255,255,0.05)',
                  border: modal.draft.trim() && !modal.publishing
                    ? '1px solid rgba(74,222,128,0.25)'
                    : '1px solid transparent',
                  color: modal.draft.trim() && !modal.publishing ? 'var(--success)' : 'rgba(255,255,255,0.2)',
                }}
              >
                {modal.publishing ? 'Publicando...' : 'Aprovar e publicar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

type ReviewCardProps = {
  review: Review
  openReplyModal: (review: Review) => void
  ignoreReview: (id: string) => void
}

function ReviewCard({ review, openReplyModal, ignoreReview }: ReviewCardProps) {
  return (
    <div
      className="rounded-2xl p-5"
      style={{
        background: 'rgba(0,0,0,0.25)',
        border: `1px solid ${(review.reply_status === 'pending' || review.reply_status === 'no_response') && review.rating <= 2
          ? 'rgba(239,68,68,0.2)'
          : 'rgba(255,255,255,0.08)'}`,
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-sm font-bold text-white">{review.author}</span>
            <StarRow rating={review.rating} />
          </div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {formatDateShort(review.review_date)}
          </p>
        </div>
        <StatusBadge status={review.reply_status} />
      </div>

      {/* Texto da avaliação */}
      {review.text && (
        <p className="text-sm mb-3" style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          &ldquo;{review.text}&rdquo;
        </p>
      )}

      {/* Resposta publicada */}
      {review.reply && (
        <div
          className="rounded-xl px-4 py-3 mb-3"
          style={{ background: 'rgba(74,222,128,0.06)', border: '1px solid rgba(74,222,128,0.12)' }}
        >
          <p className="text-xs mb-1 font-medium" style={{ color: 'var(--success)' }}>Sua resposta</p>
          <p className="text-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {review.reply}
          </p>
        </div>
      )}

      {/* Resposta sugerida (draft inline) */}
      {(review.reply_status === 'pending' || review.reply_status === 'no_response') && review.ai_reply_draft && (
        <div
          className="rounded-xl px-4 py-3 mb-3"
          style={{ background: 'rgba(14,165,233,0.06)', border: '1px solid rgba(14,165,233,0.12)' }}
        >
          <p className="text-xs mb-1 font-medium" style={{ color: 'var(--accent-bright)' }}>Resposta sugerida</p>
          <p className="text-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {review.ai_reply_draft}
          </p>
        </div>
      )}

      {/* Ações */}
      {(review.reply_status === 'pending' || review.reply_status === 'no_response') && (
        <div className="flex gap-2">
          {review.ai_reply_draft ? (
            <button
              onClick={() => openReplyModal(review)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all"
              style={{
                background: 'rgba(74,222,128,0.15)',
                border: '1px solid rgba(74,222,128,0.25)',
                color: 'var(--success)',
              }}
            >
              Aprovar e publicar
            </button>
          ) : (
            <button
              onClick={() => openReplyModal(review)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={{
                background: 'rgba(14,165,233,0.15)',
                border: '1px solid rgba(14,165,233,0.25)',
                color: 'var(--accent-bright)',
              }}
            >
              <PinIcon size={12} color="var(--accent-bright)" bg="transparent" /> Responder
            </button>
          )}
          <button
            onClick={() => openReplyModal(review)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium"
            style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-tertiary)' }}
          >
            Editar
          </button>
          <button
            onClick={() => {
              if (!window.confirm('Tem certeza que deseja ignorar esta avaliação?')) return
              ignoreReview(review.id)
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-medium"
            style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-tertiary)' }}
          >
            Ignorar
          </button>
        </div>
      )}
    </div>
  )
}

type ReviewsSectionedProps = {
  reviews: Review[]
  openReplyModal: (review: Review) => void
  ignoreReview: (id: string) => void
}

function ReviewsSectioned({ reviews, openReplyModal, ignoreReview }: ReviewsSectionedProps) {
  const pendingReviews = reviews.filter(
    r => r.reply_status === 'no_response' || r.reply_status === 'pending'
  )
  const respondedReviews = reviews.filter(r => r.reply_status === 'replied' || r.reply_status === 'ignored')

  return (
    <div className="flex flex-col gap-1">

      {/* Secao: Aguardando resposta */}
      {pendingReviews.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3 mt-2">
            <div className="w-2 h-2 rounded-full" style={{ background: '#FBBF24' }} />
            <p className="font-display font-semibold text-white text-sm">
              Aguardando resposta
            </p>
            <span
              className="text-xs font-bold px-2 py-0.5 rounded-full"
              style={{ background: 'rgba(251,191,36,0.15)', color: '#FBBF24' }}
            >
              {pendingReviews.length}
            </span>
          </div>
          <div className="flex flex-col gap-3">
            {pendingReviews.map(review => (
              <ReviewCard
                key={review.id}
                review={review}
                openReplyModal={openReplyModal}
                ignoreReview={ignoreReview}
              />
            ))}
          </div>
        </div>
      )}

      {/* Divisor visual */}
      {pendingReviews.length > 0 && respondedReviews.length > 0 && (
        <div className="mt-5 mb-1" style={{ height: 1, background: 'rgba(255,255,255,0.06)' }} />
      )}

      {/* Secao: Respondidas */}
      {respondedReviews.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3 mt-4">
            <div className="w-2 h-2 rounded-full" style={{ background: '#4ADE80' }} />
            <p className="font-display font-semibold text-white text-sm">
              Respondidas
            </p>
            <span
              className="text-xs font-bold px-2 py-0.5 rounded-full"
              style={{ background: 'rgba(74,222,128,0.1)', color: '#4ADE80' }}
            >
              {respondedReviews.length}
            </span>
          </div>
          <div className="flex flex-col gap-3">
            {respondedReviews.map(review => (
              <ReviewCard
                key={review.id}
                review={review}
                openReplyModal={openReplyModal}
                ignoreReview={ignoreReview}
              />
            ))}
          </div>
        </div>
      )}

    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const config = {
    no_response: { label: 'Sem resposta', color: '#FBBF24', dot: '#FBBF24' },
    pending: { label: 'Aguardando aprovação', color: 'var(--accent-bright)', dot: 'var(--accent-bright)' },
    replied: { label: 'Respondida', color: 'var(--success)', dot: 'var(--success)' },
    ignored: { label: 'Ignorada', color: 'var(--text-muted)', dot: 'rgba(255,255,255,0.3)' },
  }[status] ?? { label: status, color: 'var(--text-muted)', dot: 'rgba(255,255,255,0.3)' }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium shrink-0" style={{ color: config.color }}>
      <span className="rounded-full" style={{ width: 6, height: 6, background: config.dot }} />
      {config.label}
    </span>
  )
}
