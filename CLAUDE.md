@AGENTS.md

## Regra Zero: Operacional, Individual, Personalizado

**Toda feature do Destaka DEVE ser:**
1. **Operacional** com dados reais (nunca deploy sem QA end-to-end)
2. **Individual** por cliente (zero compartilhamento de dados entre orgs)
3. **Personalizada** (servicos, concorrentes, otimizacoes, metricas do cliente real)

**Checklist obrigatorio antes de marcar feature como pronta:**
- [ ] Testada com dados reais de pelo menos 1 cliente existente
- [ ] Fluxo end-to-end verificado (do trigger ate o que o usuario ve)
- [ ] Metricas conferidas contra fonte real (Stripe, Supabase, GA4)
- [ ] Nenhum dado hardcoded, placeholder ou generico
- [ ] Admin dashboard reflete a realidade (nao zeros ou dados falsos)

**Contexto:** Sessao 03/12 revelou 20+ bugs em producao (referral nunca rastreado, GA4 nunca funcionou, admin com metricas erradas, leads misturados com clientes). Features estavam deployadas mas nao operacionais. Isso nao pode se repetir.
