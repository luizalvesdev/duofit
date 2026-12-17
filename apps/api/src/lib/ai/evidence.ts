/**
 * Evidence base given to the AI, so its choices follow published findings instead of whatever it remembers.
 * Add an entry only after checking the source. `finding` must say what the study supports, limits included.
 */
export type Evidence = { finding: string; source: string; url: string }

export const TRAINING_EVIDENCE: Evidence[] = [
  {
    finding: 'Com o volume semanal igual, dividir o treino por grupos ou fazer corpo inteiro dá resultado parecido em força e massa. Escolha a divisão pela rotina da pessoa.',
    source: 'Ramos-Campo et al., 2024 (meta-análise)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/38595233/',
  },
  {
    finding: 'Com o volume semanal igual, treinar o grupo mais vezes na semana muda pouco a hipertrofia. A frequência serve para distribuir as séries.',
    source: 'Revisão de frequência e hipertrofia, 2019',
    url: 'https://pubmed.ncbi.nlm.nih.gov/30236847/',
  },
  {
    finding: 'Em homens treinados, 3 ou 6 treinos por semana deram adaptações parecidas.',
    source: 'Ensaio com 3 e 6 treinos por semana, 2018',
    url: 'https://pubmed.ncbi.nlm.nih.gov/30363041/',
  },
  {
    finding: 'Alguma variação planejada de exercícios ajuda. Trocar demais ou ao acaso pode atrapalhar os ganhos. Mantenha os principais estáveis e varie os acessórios.',
    source: 'Kassiano et al., 2022 (revisão sistemática)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/35438660/',
  },
  {
    finding: 'Mais séries semanais tendem a dar mais força, com retorno cada vez menor.',
    source: 'Meta-análise de séries semanais e força, 2017',
    url: 'https://pubmed.ncbi.nlm.nih.gov/28755103/',
  },
  {
    finding: 'Periodizar aumenta um pouco mais a força máxima, principalmente em pessoas treinadas. Para massa, com volume igual, não mostrou diferença.',
    source: 'Moesgaard et al., 2022 (meta-análise)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/35044672/',
  },
  {
    finding: 'Somar treino aeróbico à musculação não prejudicou força máxima nem massa, mas reduziu ganhos de força explosiva, mais quando feitos na mesma sessão.',
    source: 'Schumann et al., 2022 (meta-análise)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/34757594/',
  },
  {
    finding: 'Uma semana parada no meio do ciclo não melhorou a massa e reduziu um pouco o ganho de força de perna. Semana leve deve reduzir o volume, não parar, e serve para controlar o cansaço, não para crescer mais.',
    source: 'Coleman et al., 2024 (ensaio)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/38274324/',
  },
  {
    finding: 'No jiu-jitsu, força máxima, isométrica e de resistência podem estar associadas ao sucesso esportivo. Faltam estudos que testem programas completos de musculação para a modalidade.',
    source: 'Revisão de perfis físicos no jiu-jitsu, 2017',
    url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5306420/',
  },
]

export const DIET_EVIDENCE: Evidence[] = [
  {
    finding: 'Para quem treina, 1,4 a 2,0 g de proteína por kg por dia atende a maioria.',
    source: 'Jäger et al., ISSN, 2017',
    url: 'https://pubmed.ncbi.nlm.nih.gov/28642676/',
  },
  {
    finding: 'Acima de cerca de 1,6 g/kg por dia, mais proteína em média não aumentou o ganho de massa magra com musculação.',
    source: 'Morton et al., 2018 (meta-análise)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/28698222/',
  },
  {
    finding: 'Distribua a proteína em doses de 20 a 40 g (cerca de 0,25 g/kg), a cada 3 a 4 horas.',
    source: 'Jäger et al., ISSN, 2017',
    url: 'https://pubmed.ncbi.nlm.nih.gov/28642676/',
  },
  {
    finding: 'Déficit de cerca de 500 kcal por dia já impediu, em média, o ganho de massa magra com musculação. A força foi preservada. A maioria dos estudos foi com pessoas sedentárias.',
    source: 'Murphy e Koehler, 2022 (meta-análise)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/34623696/',
  },
  {
    finding: 'Em atletas, perder cerca de 0,7% do peso por semana preservou melhor a massa magra do que 1,4%. Depois de 12 meses a diferença sumiu.',
    source: 'Garthe et al., 2011 (ensaio)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/21558571/',
  },
  {
    finding: 'Para quem já usa creatina: é segura em pessoas saudáveis e pode melhorar desempenho e adaptação ao treino. Não substitui sono nem comida.',
    source: 'Kreider et al., ISSN, 2017',
    url: 'https://pubmed.ncbi.nlm.nih.gov/28615996/',
  },
]

/** Prompt block with the findings. Links stay out: the model must not write citations of its own. */
export const evidenceBlock = (items: Evidence[]) => `Evidências (siga-as nas decisões; se algo aqui contrariar um costume, vale a evidência):
${items.map((e) => `- ${e.finding} [${e.source}]`).join('\n')}
- Só cite estudos desta lista. Nunca invente estudo, autor, ano ou número. Quando a evidência for fraca ou ausente, diga que é prática comum, não fato.`
