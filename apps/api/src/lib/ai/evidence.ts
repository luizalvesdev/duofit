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
    finding: 'Para atletas em déficit moderado (cerca de 500 kcal por dia), a sugestão é de 1,8 a 2,7 g de proteína por kg. A faixa exata ainda é discutida.',
    source: 'Revisão sobre proteína e perda de peso em atletas, 2014',
    url: 'https://pubmed.ncbi.nlm.nih.gov/25014731/',
  },
  {
    finding: 'O total de proteína do dia importa mais que o horário em relação ao treino. Não é preciso comer logo depois de treinar.',
    source: 'Schoenfeld, Aragon e Krieger, 2013 (meta-análise)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/24299050/',
  },
  {
    finding: 'Para ganhar massa, excedente maior aumentou principalmente a gordura, e não a força ou o músculo. Prefira excedente pequeno. Estudo pequeno, com 21 pessoas treinadas.',
    source: 'Helms et al., 2023 (ensaio)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/37914977/',
  },
  {
    finding: 'Em musculação com até 10 séries por grupo e a pessoa alimentada, comer mais carboidrato dificilmente melhora o treino. Ajuda mais em treino longo, em jejum ou com dois treinos no dia.',
    source: 'Henselmans et al., 2022 (revisão sistemática)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/35215506/',
  },
  {
    finding: 'Em esportes de combate, não ficar abaixo de 3 a 4 g/kg de carboidrato, 1,2 a 2,0 g/kg de proteína e 0,5 a 1,0 g/kg de gordura por dia.',
    source: 'Posicionamento da ISSN para esportes de combate, 2025',
    url: 'https://pubmed.ncbi.nlm.nih.gov/40059405/',
  },
  {
    finding: 'Comer por muito tempo bem menos do que o treino exige prejudica hormônios, ossos e desempenho, e pouco carboidrato acelera o problema. Cansaço persistente e queda de rendimento pedem profissional.',
    source: 'Consenso do COI sobre deficiência de energia no esporte (REDs), 2023',
    url: 'https://pubmed.ncbi.nlm.nih.gov/37752011/',
  },
  {
    finding: 'Os maiores benefícios à saúde apareceram com 25 a 29 g de fibra por dia.',
    source: 'Reynolds et al., Lancet, 2019 (meta-análises)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/30638909/',
  },
  {
    finding: 'Com ultraprocessados à vontade, as pessoas comeram cerca de 500 kcal a mais por dia. Estudo controlado de 4 semanas, com 20 adultos.',
    source: 'Hall et al., 2019 (ensaio)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/31105044/',
  },
  {
    finding: 'Entre pouco carboidrato e pouca gordura, a diferença média de perda de peso é pequena, perto de 1 kg em um ano ou mais. Vale mais a dieta que a pessoa consegue manter.',
    source: 'Tobias et al., 2015 (meta-análise)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/26527511/',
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
