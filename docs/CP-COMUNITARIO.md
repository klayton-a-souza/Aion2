# Referências comunitárias de CP

## Progressão atualizada em 07/12/2026

As 12 faixas de [CP_PROGRESSION](../js/cp/references.js) são recomendações de progressão da comunidade. Não são requisitos oficiais do jogo.

A Visão geral e a análise em Personagens usam a última faixa alcançada. Abaixo de 700 não há referência. A partir de 3000 vale a última faixa. Por exemplo, iLvl 2530 usa a faixa 2500. Com 155 CP, o personagem já atingiu o mínimo e precisa de mais 15 para o ideal. No iLvl 2753, um CP de 186,38 é adequado e faltam 3,62 para o ideal de 190.

- **Vermelho — Abaixo do recomendado** quando o CP é inferior ao mínimo.
- **Amarelo — Adequado** do mínimo inclusivo até o ideal exclusivo.
- **Verde — Ideal** a partir do ideal, inclusive.

A barra mede o avanço até o ideal. Sem CP informado, os limites continuam visíveis e o cálculo das diferenças fica pendente. Os novos marcos do personagem principal usam o mínimo da faixa. Planos salvos, históricos e medições pessoais mantêm seus valores e unidades nos dados locais e no JSON.

## Amostras históricas de outubro de 2026

A comparação de medianas é independente da classificação de progressão. Os critérios configuráveis e as amostras editáveis abaixo servem apenas para essa comparação.

## Origem e qualidade

Dados fornecidos pelo usuário no complemento da Etapa 4, referentes ao levantamento discutido em 31/10/2026. A fonte primária não foi disponibilizada nem validada; seu endereço permanece pendente de documentação. A coleta é registrada como **outubro de 2026**, sem inventar um dia. A compilação é de **31/10/2026**.

As medianas são aproximadas, comunitárias, preliminares e sem segmentação por classe. Não são médias oficiais do servidor Global LA nem requisitos de conteúdos. CP isolado não mede desempenho em combate.

| iLvl inclusivo | Mediana de CP | Relatos da faixa |
| --- | ---: | ---: |
| 1400–1599 | 72,00 | Não informado |
| 1600–1799 | 88,00 | 4 |
| 1800–1999 | 90,00 | Não informado |
| 2000–2199 | 92,00 | Não informado |
| 2200–2399 | 107,00 | Não informado |
| 2400–2599 | 120,00 | Não informado |
| 2600–2799 | 131,00 | 2 |
| 2800+ | 158,00 | 2 |

Os **62 relatos** representam o levantamento completo. Eles não são atribuídos individualmente às faixas sem documentação. Amostras conhecidas pequenas recebem alerta; amostras desconhecidas ficam explicitamente não informadas. Todas as classificações deste levantamento são provisórias.

## Modelo e compatibilidade

`js/cp/references.js` concentra o cadastro inicial, com IDs estáveis, datas e proveniência. `js/cp/domain.js` integra as referências ao modelo configurável já existente em `cpAssessment.references`.

O cadastro usa `communityStudyVersion: 2`. A migração de escala, autorizada pelo usuário, converte somente referências iniciais identificadas por ID, intervalo, marca preliminar e mediana original na escala antiga (por exemplo, 92000 → 92). A mediana anterior fica em `scaleMigrationFrom`. Valores personalizados e referências manuais são preservados. A migração é idempotente; recargas e importações não dividem os valores novamente nem recriam referências removidas de um cadastro já versionado. A estrutura continua aceitando backups anteriores sem os campos novos. Campos não relacionados, históricos, planos, metas e resets não são modificados.

O intervalo 2800+ usa `Number.MAX_SAFE_INTEGER` internamente, coerente com os limites numéricos do modelo; a interface mostra “sem limite superior”. No formulário, deixar o máximo vazio mantém esse significado.

As referências podem ser atualizadas pelo botão “Atualizar esta referência”, ou adicionadas em “Gerenciar referências e critérios internos”. Referências manuais utilizáveis têm prioridade sobre as preliminares. Entre referências da mesma categoria, continuam valendo os critérios existentes de classe/função, intervalo, data e amostra. Uma referência marcada como insuficiente não participa da classificação. A fonte permanece pendente até o usuário informar um endereço e confirmar manualmente sua documentação; o aplicativo não verifica páginas externas automaticamente.

A tabela acima já usa a escala decimal autorizada pelo usuário. A tabela original do levantamento foi dividida por mil somente no cadastro inicial de referências; personagens, históricos e metas gravadas não são convertidos. O suporte a CP decimal permanece: `98,30` equivale a `98.30`, e não a `98300`. Para uma comparação significativa, personagem e referência precisam usar a mesma unidade.

## Fórmulas e interface

- Razão: `CP atual / mediana`.
- Diferença percentual: `(razão - 1) × 100`.
- Limite inferior: `mediana × lowerRatio`, inicialmente 0,9.
- Limite superior: `mediana × upperRatio`, inicialmente 1,1.
- Abaixo: CP estritamente inferior ao limite; acima: estritamente superior. Os dois extremos pertencem à faixa.

A classificação interpreta os números decimais armazenados como coeficientes e expoentes, compara `CP` contra `mediana × ratio` usando produtos inteiros `BigInt`, sem arredondamento nas fronteiras. A representação persistida continua sendo `Number`; nenhum BigInt é exportado para o JSON. Medianas, limites e percentuais são arredondados apenas para apresentação, com até duas casas decimais.
