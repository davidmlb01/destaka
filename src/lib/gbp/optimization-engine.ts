// GBP Optimization Engine — Story 006
// Gera sugestões de categorias, atributos, 3 versões de descrição e serviços otimizados

import { generateContent } from '@/lib/ai/client'
import { getEngineContext } from '@/lib/vertical-vocab'
import type { AuditReport, AuditGap } from './audit-engine'

export interface DescriptionVariant {
  focus: 'seo' | 'conversao' | 'confianca'
  label: string
  text: string
  char_count: number
}

export interface ServiceOptimization {
  original: string
  optimized: string
  keywords_added: string[]
}

export interface CompetitorGap {
  type: 'servico' | 'atributo'
  item: string
  offered_by: string
  question: string
}

export interface OptimizationReport {
  generated_at: string
  category_suggestions: Array<{
    category: string
    justification: string
    used_by_competitors: boolean
  }>
  attribute_suggestions: Array<{
    attribute: string
    justification: string
  }>
  competitor_gaps: CompetitorGap[]
  description_variants: DescriptionVariant[]
  service_optimizations: ServiceOptimization[]
  photo_naming: {
    convention: string
    examples: string[]
  }
  priority_order: string[]
}

export async function generateOptimizations(params: {
  auditReport: AuditReport
  specialty: string
  professionalName: string
  city: string
  neighborhood?: string
  fullAddress?: string
  currentDescription: string | null
  currentCategories: string[]
  currentServices: string[]
  competitorCategories?: string[][]
  keywordOpportunities?: string[]
  differentials?: string | null
}): Promise<OptimizationReport> {
  const {
    auditReport, specialty, professionalName, city,
    neighborhood, fullAddress,
    currentDescription, currentCategories, currentServices,
    competitorCategories = [],
    keywordOpportunities = [],
    differentials,
  } = params
  const ctx = getEngineContext(specialty)
  const location = neighborhood ? `${neighborhood}, ${city}` : city
  const locationInstruction = neighborhood
    ? `OBRIGATORIO mencionar "${neighborhood}" e "${city}" em TODAS as descricoes. Formato: "... em ${neighborhood}, ${city}". Para bairros VIZINHOS use "perto de [bairro]", NUNCA "em [bairro vizinho]". Exemplo: "${specialty} em ${neighborhood}, perto de [bairro vizinho]". NUNCA usar so "${city}" sem o bairro.`
    : `Mencione "${city}" nas descricoes. Se o endereco indicar um bairro, inclua-o (ex: "em [bairro], ${city}").`

  const sev = (g: AuditGap) => g.severity as string
  const criticalGaps = auditReport.gaps.filter((g: AuditGap) => sev(g) === 'critico' || sev(g) === 'critical' || sev(g) === 'high')
  const importantGaps = auditReport.gaps.filter((g: AuditGap) => sev(g) === 'importante' || sev(g) === 'medium' || sev(g) === 'warning')

  // Filtrar types genéricos da Places API que não são categorias GBP reais
  const GENERIC_TYPES = new Set([
    'establishment', 'point_of_interest', 'health', 'political',
    'locality', 'geocode', 'premise', 'street_address', 'route',
    'floor', 'sublocality', 'neighborhood', 'country', 'postal_code',
  ])
  const allCompetitorCats = [...new Set(competitorCategories.flat())]
    .filter(c => !GENERIC_TYPES.has(c))
  const missingFromCompetitors = allCompetitorCats.filter(
    c => !currentCategories.some(cc => cc.toLowerCase().includes(c.toLowerCase()))
  )

  const complianceNote = ctx.complianceRules
    ? `\nREGRAS DE COMPLIANCE: ${ctx.complianceRules}`
    : ''

  const prompt = `Você é ${ctx.systemPromptRole}.${complianceNote}

PERFIL ATUAL:
- Nome: ${professionalName}
- Especialidade: ${specialty}
- Cidade: ${city}${neighborhood ? `, bairro: ${neighborhood}` : ''}${fullAddress ? `\n- Endereço completo: ${fullAddress}` : ''}
- Descrição atual: ${currentDescription ?? '(vazia)'}
- Categorias atuais (${currentCategories.length}): ${currentCategories.join(', ') || '(nenhuma)'}
- Serviços atuais (${currentServices.length}): ${currentServices.slice(0, 10).join(', ') || '(nenhum)'}${differentials ? `\n- Diferenciais do negocio: ${differentials}` : ''}

GAPS DA AUDITORIA:
${criticalGaps.map((g: AuditGap) => `CRÍTICO: ${g.title} — ${g.action}`).join('\n')}
${importantGaps.map((g: AuditGap) => `IMPORTANTE: ${g.title} — ${g.action}`).join('\n')}

CATEGORIAS USADAS POR CONCORRENTES QUE FALTAM:
${missingFromCompetitors.join(', ') || '(sem dados)'}

KEYWORDS DE OPORTUNIDADE (termos que ${ctx.vocab.clientes} usam ao buscar concorrentes):
${keywordOpportunities.length > 0 ? keywordOpportunities.join(', ') : '(sem dados)'}
Incorpore essas keywords naturalmente nas descricoes e servicos otimizados.

Gere um relatório de otimização completo com este JSON:
{
  "category_suggestions": [
    { "category": "nome da categoria GBP que o negocio REALMENTE e", "justification": "por que adicionar", "used_by_competitors": true/false }
  ],
  "attribute_suggestions": [
    { "attribute": "atributo que o negocio REALMENTE tem mas nao ativou no Google", "justification": "impacto esperado" }
  ],
  "competitor_gaps": [
    {
      "type": "servico" | "atributo",
      "item": "nome do servico ou atributo que concorrentes oferecem",
      "offered_by": "nome(s) do(s) concorrente(s) que oferecem",
      "question": "pergunta direta ao profissional: 'Voce tambem oferece [item]?'"
    }
  ],
  "description_variants": [
    {
      "focus": "seo",
      "label": "Focada em palavras-chave",
      "text": "descrição de 250-750 chars com keywords naturais de ${specialty} em ${location}"
    },
    {
      "focus": "conversao",
      "label": "Focada em conversão",
      "text": "descrição com diferenciais claros e chamada para ação"
    },
    {
      "focus": "confianca",
      "label": "Focada em credibilidade",
      "text": "descrição com experiência, formação e resultados (sem prometer resultados clínicos)"
    }
  ],
  "service_optimizations": [
    { "original": "nome original", "optimized": "nome otimizado com keyword", "keywords_added": ["kw1"] }
  ],
  "photo_naming": {
    "convention": "padrão recomendado de nomeação de fotos",
    "examples": ["exemplo1.jpg", "exemplo2.jpg", "exemplo3.jpg"]
  },
  "priority_order": ["o que fazer primeiro", "segundo", "terceiro"]
}

REGRAS:
- Se ja existe descricao, OTIMIZE a existente inserindo keywords naturalmente. NAO reescreva do zero. Mantenha o tom e a essencia do texto original. Apenas enriqueca com termos de busca relevantes.
- Descricoes entre 250 e 750 caracteres
- Sem travessao (use virgula, ponto ou dois-pontos em vez de travessao)
- Sem promessa de resultado clinico
- Keywords de localizacao: ${locationInstruction}
- Maximo 5 sugestoes de categoria, 5 de atributo, 5 de otimizacao de servico
- ACENTUACAO PERFEITA: todos os textos devem ter acentos corretos em portugues brasileiro. Zero erros gramaticais.
- CATEGORIAS: sugerir APENAS categorias que descrevam o que o negocio REALMENTE e. NUNCA sugerir categorias de negocio diferente so porque concorrentes usam. Exemplo: se e fisioterapia, NAO sugerir "Studio de Pilates" ou "Academia". Sugerir apenas variantes do que ja faz (Clinica de Fisioterapia, Centro de Reabilitacao, etc).
- SERVICOS: sugerir APENAS otimizacoes de servicos que o profissional JA OFERECE (listados em "Servicos atuais"). NUNCA inventar servicos novos que ele nao faz. Otimizar = melhorar o nome com keywords, nao adicionar servicos inexistentes. Se o profissional faz Quiropraxia, otimize para "Quiropraxia Especializada em [cidade]". Mas NAO invente "Reabilitacao Infantil" se ele nao oferece isso.

Retorne APENAS o JSON, sem texto adicional.`

  const systemPrompt = `Você é ${ctx.systemPromptRole}. Responda em português brasileiro. Retorne apenas JSON válido.`

  let _fallbackReason = ''
  try {
    const raw = await generateContent(prompt, systemPrompt, 2048)
    const jsonMatch = raw.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      _fallbackReason = `LLM sem JSON: ${raw.substring(0, 200)}`
      console.error('[optimization-engine]', _fallbackReason)
    }
    if (jsonMatch) {
      // Repair JSON comum de LLM: trailing commas, comentarios, control chars
      let cleanJson = jsonMatch[0]
        .replace(/,\s*([\]}])/g, '$1')       // trailing commas
        .replace(/\/\/[^\n]*/g, '')           // single-line comments
        .replace(/\/\*[\s\S]*?\*\//g, '')     // multi-line comments
        .replace(/[\x00-\x1F\x7F]/g, (c) => c === '\n' || c === '\r' || c === '\t' ? c : '') // control chars

      let parsed: Omit<OptimizationReport, 'generated_at'>
      try {
        parsed = JSON.parse(cleanJson)
      } catch {
        // Segunda tentativa: extrair campos individualmente com regex mais agressivo
        // Escapar newlines dentro de strings JSON
        cleanJson = cleanJson.replace(/"([^"]*(?:\\.[^"]*)*)"/g, (match) => {
          return match.replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t')
        })
        try {
          parsed = JSON.parse(cleanJson)
        } catch (e2) {
          _fallbackReason = `JSON repair falhou: ${e2 instanceof Error ? e2.message : e2}. JSON (pos 5500-5700): ${cleanJson.substring(5500, 5700)}`
          throw e2
        }
      }

      // Adiciona char_count nas descrições
      const variants: DescriptionVariant[] = (parsed.description_variants ?? []).map(v => ({
        ...v,
        char_count: v.text?.length ?? 0,
      }))

      return {
        generated_at: new Date().toISOString(),
        category_suggestions: parsed.category_suggestions ?? [],
        attribute_suggestions: parsed.attribute_suggestions ?? [],
        competitor_gaps: parsed.competitor_gaps ?? [],
        description_variants: variants,
        service_optimizations: parsed.service_optimizations ?? [],
        photo_naming: parsed.photo_naming ?? {
          convention: `${specialty.toLowerCase()}-${city.toLowerCase().replace(/\s/g, '-')}-[descricao]-[numero].jpg`,
          examples: [
            `${specialty.toLowerCase()}-${city.toLowerCase()}-recepcao-01.jpg`,
            `${specialty.toLowerCase()}-${city.toLowerCase()}-fachada-01.jpg`,
          ],
        },
        priority_order: parsed.priority_order ?? [],
      }
    }
  } catch (err) {
    _fallbackReason = err instanceof Error ? err.message : String(err)
    console.error('[optimization-engine] LLM ERRO:', _fallbackReason)
  }

  console.warn('[optimization-engine] Usando fallback para', professionalName, 'em', city, '| Motivo:', _fallbackReason || 'sem JSON no response')
  const fallback = getFallbackReport(specialty, city, neighborhood ?? '', currentDescription, missingFromCompetitors, ctx)
  return { ...fallback, _fallbackReason: _fallbackReason || 'LLM nao retornou JSON' } as OptimizationReport
}

function getFallbackReport(
  specialty: string,
  city: string,
  neighborhood: string,
  currentDescription: string | null,
  missingCategories: string[],
  ctx: ReturnType<typeof getEngineContext>
): OptimizationReport {
  const location = neighborhood ? `${neighborhood}, ${city}` : city
  const slug = `${specialty.toLowerCase()}-${(neighborhood || city).toLowerCase().replace(/\s/g, '-')}`
  // Fallback NAO gera atributos genéricos - so a LLM produz atributos personalizados
  const attributeSuggestions: Array<{ attribute: string; justification: string }> = []

  return {
    generated_at: new Date().toISOString(),
    competitor_gaps: [],
    category_suggestions: missingCategories.slice(0, 3).map(c => ({
      category: c,
      justification: 'Categoria usada por concorrentes na mesma região.',
      used_by_competitors: true,
    })),
    attribute_suggestions: attributeSuggestions,
    description_variants: [
      {
        focus: 'seo',
        label: 'Focada em palavras-chave',
        text: `${specialty} em ${location}. Atendimento especializado com foco no bem-estar dos ${ctx.vocab.clientes}. Agende agora.`,
        char_count: 0,
      },
      {
        focus: 'conversao',
        label: 'Focada em conversão',
        text: currentDescription ?? `Oferecemos atendimento de qualidade em ${location}. Nossa equipe está pronta para atender você. Agende agora.`,
        char_count: 0,
      },
      {
        focus: 'confianca',
        label: 'Focada em credibilidade',
        text: `${ctx.vocab.profissional.charAt(0).toUpperCase() + ctx.vocab.profissional.slice(1)} com dedicação ao atendimento humanizado em ${location}. Cada ${ctx.vocab.cliente} recebe atenção individual e cuidado completo.`,
        char_count: 0,
      },
    ],
    service_optimizations: [],
    photo_naming: {
      convention: `${slug}-[descricao]-[numero].jpg`,
      examples: [`${slug}-recepcao-01.jpg`, `${slug}-fachada-01.jpg`, `${slug}-equipe-01.jpg`],
    },
    priority_order: [
      'Adicionar descrição ao perfil',
      'Configurar categorias secundárias',
      'Ativar atributos disponíveis',
    ],
  }
}
