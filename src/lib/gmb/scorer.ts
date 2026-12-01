// =============================================================================
// DESTAKA - Score Calculator
// Algoritmo conforme docs/architecture/gmm-architecture.md secao 7
// =============================================================================

export interface GmbProfileData {
  // Informacoes basicas
  hasName: boolean
  hasPhone: boolean
  hasAddress: boolean
  hasHours: boolean
  hasWebsite: boolean
  hasCategory: boolean
  // Fotos
  hasLogoPhoto: boolean
  spacePhotosCount: number   // fotos do espaco/interior
  totalPhotosCount: number
  hasCoverPhoto: boolean
  // Avaliacoes
  reviewsCount: number
  reviewsAvgRating: number
  reviewsRepliedCount: number
  // Posts
  lastPostDaysAgo: number | null  // null = nunca postou
  // Servicos
  servicesCount: number
  servicesWithDescCount: number
  // Atributos
  attributesCount: number
  // Metadata
  category: string
  locationName: string
}

export interface CategoryScore {
  name: string
  label: string
  score: number
  maxScore: number
  percentage: number
  issues: ScoreIssue[]
  unavailable?: boolean
}

export interface ScoreIssue {
  field: string
  severity: 'critical' | 'warning' | 'info'
  message: string
  impact: number
}

export interface ScoreResult {
  total: number
  categories: {
    info: CategoryScore
    photos: CategoryScore
    reviews: CategoryScore
    posts: CategoryScore
    services: CategoryScore
    attributes: CategoryScore
  }
}

export function calculateScore(profile: GmbProfileData, publicScan = false): ScoreResult {
  const info = scoreInfo(profile)
  const photos = scorePhotos(profile)
  const reviews = scoreReviews(profile, publicScan)
  const posts = scorePosts(profile, publicScan)
  const services = scoreServices(profile, publicScan)
  const attributes = scoreAttributes(profile, publicScan)

  // Em scans publicos, categorias indisponiveis nao contam no denominador
  // O total e reescalonado para 100 baseado apenas nas categorias disponiveis
  if (publicScan) {
    const allCats = [info, photos, reviews, posts, services, attributes]
    const available = allCats.filter(c => !c.unavailable)
    const totalScore = available.reduce((s, c) => s + c.score, 0)
    const totalMax = available.reduce((s, c) => s + c.maxScore, 0)
    const total = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0
    return { total, categories: { info, photos, reviews, posts, services, attributes } }
  }

  const total = info.score + photos.score + reviews.score + posts.score + services.score + attributes.score
  return { total, categories: { info, photos, reviews, posts, services, attributes } }
}

function scoreInfo(p: GmbProfileData): CategoryScore {
  const issues: ScoreIssue[] = []
  let score = 0

  if (p.hasName) score += 5
  else issues.push({ field: 'name', severity: 'critical', message: 'Nome do negócio não preenchido', impact: 5 })

  if (p.hasPhone) score += 5
  else issues.push({ field: 'phone', severity: 'critical', message: 'Telefone não cadastrado, clientes não conseguem ligar', impact: 5 })

  if (p.hasAddress) score += 5
  else issues.push({ field: 'address', severity: 'critical', message: 'Endereço não configurado, não aparece no Maps', impact: 5 })

  if (p.hasHours) score += 5
  else issues.push({ field: 'hours', severity: 'warning', message: 'Horário de funcionamento não definido', impact: 5 })

  if (p.hasWebsite) score += 3
  else issues.push({ field: 'website', severity: 'info', message: 'Website não vinculado', impact: 3 })

  if (p.hasCategory) score += 2
  else issues.push({ field: 'category', severity: 'warning', message: 'Categoria principal não definida', impact: 2 })

  return makeCategory('info', 'Informações Básicas', score, 25, issues)
}

function scorePhotos(p: GmbProfileData): CategoryScore {
  const issues: ScoreIssue[] = []
  let score = 0

  if (p.hasLogoPhoto) score += 5
  else issues.push({ field: 'logo', severity: 'warning', message: 'Sem foto de logotipo, passa menos credibilidade', impact: 5 })

  if (p.spacePhotosCount >= 3) score += 5
  else issues.push({ field: 'space_photos', severity: 'warning', message: `Só ${p.spacePhotosCount} ${p.spacePhotosCount === 1 ? 'foto' : 'fotos'} do espaço, ideal: 3+`, impact: 5 })

  if (p.totalPhotosCount >= 5) score += 5
  else issues.push({ field: 'total_photos', severity: 'warning', message: `Apenas ${p.totalPhotosCount} ${p.totalPhotosCount === 1 ? 'foto' : 'fotos'} no total, ideal: 5+`, impact: 5 })

  if (p.hasCoverPhoto) score += 5
  else issues.push({ field: 'cover', severity: 'info', message: 'Sem foto de capa personalizada', impact: 5 })

  return makeCategory('photos', 'Fotos', score, 20, issues)
}

function scoreReviews(p: GmbProfileData, publicScan = false): CategoryScore {
  const issues: ScoreIssue[] = []
  let score = 0

  // Volume de avaliacoes (10 pts): escala progressiva
  if (p.reviewsCount >= 50) {
    score += 10
  } else if (p.reviewsCount >= 25) {
    score += 7
    issues.push({ field: 'reviews_count', severity: 'warning', message: `${p.reviewsCount} avaliações. Perfis com 50+ dominam o ranking local`, impact: 3 })
  } else if (p.reviewsCount >= 10) {
    score += 4
    issues.push({ field: 'reviews_count', severity: 'warning', message: `${p.reviewsCount} avaliações. Perfis com 50+ dominam o ranking local`, impact: 6 })
  } else if (p.reviewsCount >= 5) {
    score += 2
    issues.push({ field: 'reviews_count', severity: 'critical', message: `Apenas ${p.reviewsCount} avaliações. Perfis com 50+ dominam o ranking local`, impact: 8 })
  } else {
    issues.push({ field: 'reviews_count', severity: 'critical', message: `Apenas ${p.reviewsCount} ${p.reviewsCount === 1 ? 'avaliação' : 'avaliações'}. Perfis com 50+ avaliações dominam o ranking local`, impact: 10 })
  }

  // Media de estrelas (8 pts)
  if (p.reviewsAvgRating >= 4.5) {
    score += 8
  } else if (p.reviewsAvgRating >= 4.0) {
    score += 6
    issues.push({ field: 'rating', severity: 'info', message: `Nota média ${p.reviewsAvgRating.toFixed(1)}, ideal: 4.5+`, impact: 2 })
  } else if (p.reviewsAvgRating >= 3.5) {
    score += 3
    issues.push({ field: 'rating', severity: 'warning', message: `Nota média ${p.reviewsAvgRating.toFixed(1)}, ideal: 4.5+`, impact: 5 })
  } else {
    issues.push({ field: 'rating', severity: 'critical', message: `Nota média ${p.reviewsAvgRating.toFixed(1)}, meta: 4.0+`, impact: 8 })
  }

  // Taxa de resposta (5 pts)
  if (publicScan) {
    // A Places API (legado) nao retorna respostas do proprietario
    // Nao penalizar: apenas orientar
    issues.push({ field: 'reply_rate', severity: 'info', message: 'Taxa de resposta não disponível na verificação pública. Conecte seu perfil para análise completa', impact: 0 })
  } else {
    const replyRate = p.reviewsCount > 0 ? p.reviewsRepliedCount / p.reviewsCount : 0
    if (replyRate >= 0.8) {
      score += 5
    } else if (replyRate >= 0.5) {
      score += 3
      issues.push({ field: 'reply_rate', severity: 'warning', message: `${Math.round(replyRate * 100)}% das avaliações respondidas, ideal: 80%+`, impact: 2 })
    } else if (replyRate >= 0.2) {
      score += 1
      issues.push({ field: 'reply_rate', severity: 'warning', message: `Apenas ${Math.round(replyRate * 100)}% das avaliações respondidas, ideal: 80%+`, impact: 4 })
    } else {
      issues.push({ field: 'reply_rate', severity: 'critical', message: p.reviewsRepliedCount === 0 ? 'Nenhuma avaliação respondida. O Google prioriza perfis que respondem' : `Apenas ${Math.round(replyRate * 100)}% respondidas, ideal: 80%+`, impact: 5 })
    }
  }

  // Max atingivel em scan publico: 18/25 (sem taxa de resposta)
  // Max atingivel em scan autenticado: 23/25 (volume granular ate 50 reviews)
  return makeCategory('reviews', 'Avaliações', score, 25, issues)
}

function scorePosts(p: GmbProfileData, publicScan = false): CategoryScore {
  if (publicScan) {
    return makeCategory('posts', 'Posts', 0, 15, [
      { field: 'posts_unavailable', severity: 'info', message: 'Histórico de posts não disponível na verificação pública. Conecte seu perfil para avaliar', impact: 0 },
    ], true)
  }

  const issues: ScoreIssue[] = []
  let score = 0

  if (p.lastPostDaysAgo !== null && p.lastPostDaysAgo <= 7) {
    score += 10
  } else if (p.lastPostDaysAgo !== null && p.lastPostDaysAgo <= 30) {
    score += 5
    issues.push({ field: 'post_recency', severity: 'info', message: 'Último post há mais de 7 dias, poste toda semana', impact: 5 })
  } else {
    issues.push({ field: 'posts', severity: 'critical', message: p.lastPostDaysAgo === null ? 'Nunca publicou um post' : `Último post há ${p.lastPostDaysAgo} dias`, impact: 15 })
  }

  return makeCategory('posts', 'Posts', score, 15, issues)
}

function scoreServices(p: GmbProfileData, publicScan = false): CategoryScore {
  if (publicScan) {
    return makeCategory('services', 'Serviços', 0, 10, [
      { field: 'services_unavailable', severity: 'info', message: 'Lista de serviços não disponível na verificação pública. Conecte seu perfil para avaliar', impact: 0 },
    ], true)
  }

  const issues: ScoreIssue[] = []
  let score = 0

  if (p.servicesCount >= 3) score += 5
  else issues.push({ field: 'services_count', severity: 'warning', message: `Apenas ${p.servicesCount} ${p.servicesCount === 1 ? 'serviço listado' : 'serviços listados'}, ideal: 3+`, impact: 5 })

  if (p.servicesWithDescCount >= p.servicesCount && p.servicesCount > 0) score += 5
  else issues.push({ field: 'services_desc', severity: 'info', message: 'Serviços sem descrição detalhada', impact: 5 })

  return makeCategory('services', 'Serviços', score, 10, issues)
}

function scoreAttributes(p: GmbProfileData, publicScan = false): CategoryScore {
  if (publicScan) {
    return makeCategory('attributes', 'Atributos', 0, 5, [
      { field: 'attributes_unavailable', severity: 'info', message: 'Atributos não disponíveis na verificação pública. Conecte seu perfil para avaliar', impact: 0 },
    ], true)
  }

  const issues: ScoreIssue[] = []
  let score = 0

  if (p.attributesCount >= 5) score += 5
  else issues.push({ field: 'attributes', severity: 'warning', message: `Apenas ${p.attributesCount} ${p.attributesCount === 1 ? 'atributo' : 'atributos'}, ideal: 5+ (ex: Wi-Fi, estacionamento, acessível)`, impact: 5 })

  return makeCategory('attributes', 'Atributos', score, 5, issues)
}

function makeCategory(
  name: string,
  label: string,
  score: number,
  maxScore: number,
  issues: ScoreIssue[],
  unavailable = false
): CategoryScore {
  const capped = Math.min(score, maxScore)
  return {
    name,
    label,
    score: capped,
    maxScore,
    percentage: Math.min(100, Math.round((capped / maxScore) * 100)),
    issues,
    ...(unavailable ? { unavailable: true } : {}),
  }
}
