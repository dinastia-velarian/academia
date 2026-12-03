# Documento 4 — Base de conhecimento do Diplomacia

Consulta: 30/11/2026 (America/Sao_Paulo). Repositório: [5b629b2](https://github.com/dinastia-velarian/academia/tree/5b629b2886244837abf97a8c7136ec1dd2d5c01d), main. Auditoria somente de leitura. Sem merge, commit, deploy, reset ou alteração de dados reais.

## Uso e classes de evidência

Esta base resume regras consultadas em português brasileiro. Não reproduz o texto integral da Wiki e não é uma exportação de termos do jogo. Cada registro tem ID estável, URL e data; JSON anexo permite revisão incremental. “Confirmado oficialmente” significa sustentado pela página oficial consultada, não testado mediante gasto no jogo.

- Confirmado oficialmente: registros K01–K40 abaixo.
- Confirmado experimentalmente: no jogo, nenhuma nova regra confirmada nesta auditoria; testes locais confirmam comportamento da Academia, não o servidor do jogo.
- Recomendação estratégica: ordem de habilidades, reservas financeiras, coordenação, buffer e Blitzkrieg são decisões de jogadores.
- Hipótese: equações de arredondamento de fábrica, restrições de alvos por tropa, poderes extras de Inteligência/Educação e detalhes de blocos/religiões sem fonte completa.
- Desatualizado: modelo de manutenção de edifícios provinciais e tabela militar anterior quando comparados à documentação atual. A manutenção de prédios partidários permanece documentada.

## Glossário

| Termo | Definição e unidade |
| --- | --- |
| HP | Saúde de 0 a 100. Turno consome 100 HP; não é experiência. |
| Pílula/comprimido | Item que repõe 1 HP; 1 diamante produz 5 pílulas. |
| XP da conta | Experiência que aumenta nível de jogador; não confundir com XP de fábrica. |
| XP de fábrica | 100 por turno; habilita evolução ao atingir a exigência. |
| Pontos de trabalho/Labor Points | 100 por turno ao trabalhador; podem entrar em acordo de bônus. Não equivalem automaticamente a XP da conta. |
| EP no simulador | Rótulo da referência/legado usado para quantidade energética. A Academia deve explicitar HP consumido e evitar confundir com XP. |
| Moeda¤ | Dinheiro virtual do jogo. Não corresponde a R$. |
| NTE/REE/TRM | NTE turco e REE inglês identificam o recurso de terras raras na documentação. TRM é tradução local usada em aulas; conferir rótulo PT do cliente, sem criar recurso novo. |
| Nível de conta | Progressão por XP; requisitos políticos e bônus. |
| Nível de habilidade | 1–999 treinável; quatro habilidades independentes. |
| Quartel | Habilidade e tela militar, não edifício provincial Base Militar. |
| Capacidade | Número de unidades, independente da força unitária. |
| Força-base | Soma dequantidade×peso unitário no exército principal. |
| Dano | Força modificada por bônus e condições de guerra. |
| Reserva | Estoque militar separado, sem força na contribuição e reposição automática de mesmo tipo. |
| Índice 10+ | Melhor província do ranking. Código 11 é representação da interface, não 11%. |
| Nação | Identidade diferente de localização e cidadania; afeta bônus específicos. |
| Cidadania | Vínculo político que determina votos e cargos, sem deslocar jogador. |
| Front | Jargão para frente/guerra específica; duração depende do tipo. |
| Buffer | Tática de jogadores apoiada na transferência de guerras existentes; não proteção automática. |
| Tesouro nacional | Recursos do Estado; diferente de tesouro provincial, fábrica, partido ou pessoa. |
| RP | Narrativa e acordos comunitários que não executam ações oficiais automaticamente. |

## K01 — Cadastro e conta

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Registration_&_Login.

Cadastro por Google ou Apple no primeiro acesso, para pessoas de 13 anos ou mais. Uma conta por pessoa. Recursos iniciais:250.000 moedas,1.000 diamantes,10.000 pílulas,200 infantarias,100 caças e 1.000 unidades de cada recurso. Primeira troca de nome gratuita; seguintes custam 50 diamantes.

## K02 — Província inicial e nação

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Starting_Province.

A província inicial é atribuída automaticamente. Localização, cidadania e nação são vínculos distintos. A escolha de nação tem carência de 45 dias e pode conferir bônus de combate de 25% ou 30%, conforme o tipo de guerra e o território envolvido.

## K03 — Interface

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Interface_Guide.

As seis áreas principais são Início, Guerras, Mapa, Negócios, Imprensa e Perfil. Menus adicionais podem variar por versão ou plataforma. A Academia deve diferenciar sua própria autenticação da autenticação do jogo.

## K04 — Rotina e missões diárias

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Daily_Routine.

Missões diárias reiniciam à 00:00 UTC e exigem resgate da recompensa. O conjunto rende 90.000 moedas,720 XP e 120 diamantes. A missão de batalha exige contribuição em guerra real; operação militar não conta. A missão de imprensa exige nível 10 e avaliações de artigos de cinco autores distintos.

## K05 — Missões iniciais

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Starter_Quests.

As seis missões iniciais são sequenciais e rendem 450.000 moedas e 1.250 diamantes, sem XP. Recompensas são automáticas. A sequência envolve trabalho, operação militar, partido, exploração dos menus, publicação de artigo e início de melhoria de habilidade.

## K06 — Regras de conduta

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Rules.

O resumo oficial proíbe contas múltiplas, bots, exploração de falhas e negociação externa de moeda, diamantes ou contas. Há regras de nomes e conduta. Compras na loja exigem declaração de 18 anos ou mais. Os termos apresentados no jogo prevalecem sobre o resumo da Wiki.

## K07 — Nível e experiência

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Level_System.

A curva começa com 250 XP por avanço e cresce aproximadamente por 1,085 até 80; depois por 1,3 até 90 e por 1,4 acima disso. XP de trabalho: (50+5 F)×0,3. XP de guerra: dano/10, mínimo 5. Suprimentos, broche e bônus partidário multiplicam o XP elegível; recompensas fixas não recebem esses bônus. Arredondamentos completos precisam de evidência própria.

## K08 — Trabalho e HP

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Work_System.

Um turno exige e consome 100 HP. O máximo é 100 HP. Regeneração a cada seis minutos:3,4,5,6 ou 7 HP, conforme saúde provincial. Uma pílula repõe 1 HP e um diamante produz cinco pílulas. O preenchimento usa a quantidade necessária para completar o HP, com intervalo de dez minutos entre usos. É preciso estar na província da fábrica e não viajar. Cada turno acrescenta 100 XP à fábrica.

## K09 — Cotas produtivas

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Work_System.

Cada turno consome 0,5 da cota provincial. A cota de cada recurso é 800; a de diamantes varia de 1.300 a 1.900 conforme a província. Reinício à 00:00 UTC+3. Cota esgotada, armazém cheio ou tesouro incapaz de cobrir salário fixo podem impedir o trabalho.

## K10 — Criação e gestão de fábricas

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Building_&_Managing_Factories.

Abertura de fábrica em moedas: diamantes 10.000; couro 15.000; NTE25.000; petróleo 30.000; ouro 45.000. Recursos exigem Cientista 100. O teto da fábrica é 200. A melhoria custa 10+5 F diamantes e demandaXP com crescimento aproximado de 6%. A tabela oficial deXP inteiro não é explicada por inteiro pelo modelo atual da Academia.

## K11 — Gestão de trabalhadores

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Building_&_Managing_Factories.

Capacidade de trabalhadores: cinco até o nível 10;20 até 50;50 até 100;100 a partir de 101. Salário percentual entre 0 e 100% do resultado após impostos, ou fixo de 1 a 10.000.000 moedas pago pelo tesouro. Mover custa 500 diamantes. Fechar devolve 75% dos diamantes de evolução; os recursos guardados não são devolvidos.

## K12 — Leilões de fábrica

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Building_&_Managing_Factories.

Fábricas de nível 100 ou mais podem ser leiloadas. Duas entram por dia às 18:00 UTC+3, por 24 horas. Licitantes precisam de nível 60. Aumento mínimo de 1% e 25 diamantes. Lance nos últimos cinco minutos prorroga cinco minutos, até 60 no total. O vendedor recebe 95% do lance. Nova venda fica bloqueada por 30 dias.

## K13 — Produção e bônus

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Factory_Types.

Produção-base por turno:20 diamantes mais 1.293 moedas; couro 92; NTE61; petróleo 40; ouro 25. Multiplicador da fábrica:1+0,039(F−1). A documentação descreve bônus regional, nível do jogador e Cientista antes dos impostos. Imposto nacional precede o provincial. Desenvolvimento e edito incidem depois; salário e Burocracia são considerados ao final. Os 20 diamantes não variam. A implementação exata da composição produtiva deve preservar a ordem e seus arredondamentos.

## K14 — Mercado e estoque

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Market.

O mercado negocia quatro recursos por moeda virtual, sem comissão ou imposto de mercado. Uma oferta ativa por recurso, intervalo de dez minutos, quantidade de 1 a 40.000 e preço unitário de 1 a 1.000.000. Embargo pode ocultar ofertas. Leilão de diamantes exige nível 30 e lance-base de 1.000.000. Capacidade por recurso: (8.000+2.000 L)×(1+0,005 C+0,01 A).

## K15 — Transferências e doações

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Donations_&_Money_Transfers.

Enviar moedas a outro jogador exige nível 20 e valor de 100 a 1.000.000.000 por operação. Essa via não envia diretamente diamantes ou recursos. Doações a tesouros são irreversíveis. O governador transfere recursos do tesouro provincial ao Estado. Não é possível doar ao tesouro de província independente.

## K16 — Habilidades

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Skill_System.

As quatro habilidades treináveis vão de 1 a 999. Quartel dá capacidade 400+B e 0,30% de poder por nível; Técnicas de Guerra dá 0,5% de dano; Cientista afeta produção, renda e estoque; Suprimentos dá 0,25% deXP e reduz custos de tropas em 0,05% por nível. Pontos adicionais de arma em Técnicas podem ultrapassar o teto treinável.

## K17 — Melhoria de habilidades

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Skill_System.

Custo em moedas:250 n. Diamantes: teto(max(5,teto(n/10)×5)×1,5). Tempo monetário:18(n/50)^2,5 minutos; diamantes:4,5(n/50)^2,5 minutos, mínimo de um minuto em cada via. A Wiki informa arredondamento para minuto inteiro antes dos descontos. Educação, Engenharia e Premium 25% somam, com teto de 90%; Acadêmico multiplica por 0,9 depois. A regra precisa para empates e segundos finais ainda exige exemplo verificável.

## K18 — Automação e carreira

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Skill_System.

Somente uma habilidade evolui por vez. Premium permite automação de 24 horas com diamantes; com moedas também é necessário nível 75 da conta. Saldo insuficiente, fim do Premium ou habilidade 999 encerram a automação. Carreira acadêmica usa o índice educacional da província vinculada em vez da localização. Cancelar uma melhoria não reembolsa o gasto.

## K19 — Passivas

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Passive_Skills.

Pontos passivos totais: nível da conta menos um. Impostos:0,5% por ponto até 30, como desconto relativo sobre a cobrança; Voo Rápido:1% até 25; Armazém:1% até 25; Propaganda: menos um minuto até 30 pontos. Primeiro reset gratuito; seguintes custam 500 diamantes. Não se alteram passivas durante viagem.

## K20 — Classes

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Class_System.

Militar recebe 50 níveis de Técnicas na primeira escolha e 20% de dano passivo. Burocracia recebe 50 de Quartel e bônus de 20% em moedas de fábrica de diamantes ou 10% em recursos. Acadêmico recebe 50 de Cientista e elevação inicial até nível 5, com 10% de redução de tempo. Rebelde tem 30% apenas no lado rebelde de revoltas/independências e assinatura por 125 em vez de 250 diamantes. Trocas têm carência de sete dias; bônus iniciais não se repetem.

## K21 — Quartel e reserva

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Barracks.

Capacidade principal:400+B unidades. Reserva: piso((400+B)/2). A reserva não soma força às contribuições nem toma perdas; repõe imediatamente unidades perdidas do mesmo tipo no principal. Transferências gratuitas respeitam capacidade. Treinamento é instantâneo.

## K22 — Unidades e dano

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Units_&_Weapons.

Pesos das cinco unidades:1,2,3,4,5. Desbloqueios por Quartel:1,5,15,30,50. O dano combina força-base, bônus somáveis e multiplicadores de índice, classe, nação e sede de guerra partidária. Distância incide ao final em independências. Premium 50% apenas em operações; Defesa 20% apenas em guerras do próprio país. A tabela monetária e material está no documento 3.

## K23 — Tipos e fases de guerra

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/War_Mechanics.

Conquista exige autorização parlamentar, províncias adjacentes e ausência de paz, com 30 minutos de preparação e 24 horas de guerra. Rebelião tem cinco minutos de preparação dentro das 24 horas totais. Independência tem cinco minutos mais 24 horas. Operações duram sete dias, com participação de 24 horas e ataques horários gratuitos. Eventos têm regras próprias e não causam perdas de tropas.

## K24 — Combate e perdas

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/War_Mechanics.

Existe um ataque gratuito por hora; outros custam 100 HP. Auto Normal pode realizar até dois ataques por hora. FullFocus pode chegar a sete, usando pílulas e o gratuito, sem exigir Premium. Após cada contribuição há 9% de chance de perdas de 1% do principal, mínimo de uma unidade. Operações também podem causar perdas. Isso não é probabilidade de vitória.

## K25 — Rebelião e independência

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/War_Mechanics.

Felicidade nacional abaixo de 50 permite revolta por cidadãos. Independência pode surgir se a soma dos quatro índices for menor que 15 ou a felicidade provincial menor que 70. São necessárias três assinaturas válidas em 48 horas, nível 20, conta com 14 dias, presença local e 250 diamantes (125 para Rebelde). A distância pode reduzir o dano em 0/10/25/40/55/70%. Vitória dá cinco dias de paz e eleição fundadora após 72 horas.

## K26 — Conquista e fronts

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/How_Provinces_Change_Hands.

Soberania muda por conquista, transferência, independência e fundação de Estado. Guerras existentes podem passar ao novo dono conservando dano acumulado. Guerra em que o novo dono passa a lutar contra si mesmo é anulada. Quando várias guerras visam a mesma província, resolve-se primeiro a que terminar antes. Essas regras podem fundamentar a tática chamada buffer, sem garantir recuperação.

## K27 — Mapa, tesouro e impostos

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Map_&_Provinces.

Impostos nacional e provincial são sequenciais. Alíquotas provinciais máximas:20% em recursos e 10% nas moedas de fábrica de diamantes. Felicidade provincial=100−0,5 ×soma das alíquotas. Felicidade nacional considera 100−0,2 ×soma de impostos, penalidades de guerras e modificadores de regime. Índices são rankings relativos, não quantidades fixas de edifícios.

## K28 — Construções

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Buildings_&_Infrastructure.

Quatro edifícios provinciais. Custo da unidadeN=base×[1+0,1 ×piso((N−1)/25)]. Máximo de 100 por ação. Não existe manutenção desses edifícios. O tesouro provincial paga; governador, presidente e Obras Públicas constroem. Índices usam ranking mundial: primeiro 10+, seguido de faixas de 10%. Conquista destrói metade dos edifícios e saqueia 30% do valor; independência preserva as construções.

## K29 — Viagem e vistos

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Travel.

Tempo de voo=min(distância/5.000,6 horas). Taxa 50 moedas/km, primeiro voo gratuito. Voo Rápido e item de aeronave somam até 50% de redução; o bônus do escritório de viagens partidário é adicional. Até três vistos aprovados e cinco pedidos pendentes; presidente ou Relações Exteriores decidem. Viagem interrompe automações e impede trabalho/combate.

## K30 — Cidadania

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Citizenship.

Cidadania não muda localização. Um pedido pendente por vez;24 horas entre mudanças voluntárias e 24 horas para votar. Cidadania independente exige presença e 250.000 moedas. Vitória de independência torna apoiadores cidadãos e trava mudança por três dias. Mudança pode encerrar ministério, governo provincial, mandato e votos. Regimes alteram a autoridade de aprovação.

## K31 — Eleições

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Elections.

Votação dura 24 horas e o novo ciclo começa sete dias após seu fim. Nomeação ocorre nas 24 horas anteriores. Para votar: nível 15, cidadania e carência de 24 horas. Parlamento distribui assentos por Hamilton. Padrão de 50 cadeiras,20 em Estado novo; parlamentar precisa de nível 20. Fundação inicia 72 horas após independência; sem votos válidos é adiada por três dias.

## K32 — Parlamento

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Parliament.

Parlamentares e gabinete propõem e votam, com um voto por pessoa. Prazo usual 24 horas; aprovação de recebimento de província dura uma hora. Existem maioria simples, absoluta e condições adicionais de 70% ou 80%. Presidente/Exterior podem decidir autorização de guerra; Economia decide tributos e transferências. Leis livres e orçamento simbólico são RP e não transferem moeda automaticamente.

## K33 — Cargos e diplomacia

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Cabinet.

Presidente nomeia sete ministros. Defesa tem bônus de 20% em guerras do Estado e pode propor autorização de guerra. Interior atua em cidadania e governadores; Exterior em guerra, alianças, embargo e vistos; Economia em tributos e transferências; Inteligência em histórico de vistos de sete dias e cidadania; Obras em construção; Educação em carreiras. Aliança não significa proteção automática. Novos regimes alteram competências.

## K34 — Regimes

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Forms_of_Government.

Existem república, ditadura, república parlamentar e monarquia constitucional. Primeiro-ministro vem do partido com mais assentos; se o líder for inelegível, tenta-se vice ou membro do mesmo partido antes do próximo partido. Não há eleição nova na transição. Mudança de regime impõe sete dias de carência e 72 horas sem transferências externas. No parlamentarismo, o PM não veta; o chefe cerimonial pode devolver uma lei, que precisará de 60% além de sua regra-base.

## K35 — Monarquia e sucessão

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Forms_of_Government.

Monarquia combina monarca vitalício e primeiro-ministro executivo. Até dois herdeiros dependem de aprovação parlamentar. Após 48 horas de inatividade pode haver regente; após sete dias ocorre sucessão. Prestígio de 0 a 100 afeta estabilidade, salário e felicidade. Revolta com prestígio abaixo de 50 derruba a monarquia. Títulos honorários e visitas não conferem poderes extras.

## K36 — Partidos e ideologias

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Political_Parties.

Fundar partido é gratuito, exige nível 20, cidadania e não pertencer a outro partido. A sede determina o Estado do partido. Membro central: três dias de filiação, nível 70 e acesso naquele dia. Salários até 2,5 milhões, exceto líder. Quatro prédios até nível 5, com custos 5/15/35/75/150 milhões e tempos 1/3/8/16/24 horas. Manutenção partidária de 0,5% por noite permanece vigente. Onze ideologias não alteram diretamente atributos.

## K37 — Cessar-fogo

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Ceasefire.

Cessar-fogo exige proposta e aceite entre as autoridades dos dois Estados, apenas em conquista ativa. Encerra sem vencedor, transferência territorial ou saque. Empate em conquista produz o mesmo resultado. Revoltas, independências, operações e eventos não oferecem cessar-fogo.

## K38 — Imprensa e jornais

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Press_&_Newspapers.

Artigo pessoal: título de 3 a 80 caracteres, corpo de 10 a 5.000 e intervalo de 60 minutos, reduzível a 30. Foto até 2 MB. Enquetes de duas a cinco opções. Prêmio por idioma de 250 diamantes, com 500 para o vencedor mundial; partido e contas oficiais não concorrem. Jornal exige nível 10 e 100.000 moedas. Cada integrante tem uma publicação por dia; recém-admitidos começam no dia seguinte.

## K39 — Perfil e conquistas

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Badges_&_Achievements.

Medalhas são automáticas e de prestígio, sem recompensa financeira própria. Há marcos sociais, econômicos, políticos e militares. Vitória exige contribuição e que o lado em que o jogador causou mais dano vença. Cessar-fogo, treino e evento não contam. O sistema consulta conquistas em ações específicas; a atualização não é necessariamente imediata sem uma ação elegível.

## K40 — Aparência e perfil

**Classe:** Confirmado oficialmente. **Consulta:**30/11/2026. **Fonte:**https://wiki.diplomacia.com.tr/wiki/Player_Profile.

Estilos de nome duram uma semana e custam 2/10/25/70 milhões. Não há reembolso; é possível antecipar até quatro semanas. Elite mantido sem interrupção dá coroa e contador; expirar reinicia o contador. Isso não é o mesmo que Premium ou monarquia governamental.

## Premissas e conflitos que não devem virar constantes oficiais

| ID | Premissa | Estado | Como fechar |
| --- | --- | --- | --- |
| P01 | Premium 0,65 e ordem multiplicativa do motor | Conflita com 25% e soma na Wiki | Prévia de melhoria com bônus isolados e combinados. |
| P02 | Floor da soma de XP de fábrica com base 150 | Conflita com tabela oficial inteira | Capturar tabela/preview e regra do desenvolvedor. |
| P03 | Custos militares antigos da referência | Conflitam com tabela oficial | Preview sem desconto e com Suprimentos conhecido. |
| P04 | Arredondar diamantes de reposição e tempo só no final | Não modela ações com HP inicial/cooldown | Trajetória documentada, sem efetuar compras. |
| P05 | Toda unidade possui regras de alvo terra/mar/ar | Não confirmado nas páginas atuais | Tela oficial ou comunicado. |
| P06 | Inteligência consulta permissão de trabalho; Educação remove carreira | Não confirmado no rol consultado | Captura de cada função com conta já autorizada. |
| P07 | Bloco formal: custos, quórum, membros e liderança | Mapa BLOC confirma nomenclatura, não catálogo completo | Manual ou tela oficial dos comandos. |
| P08 | Religião e benefícios Premium completos | Não há manual específico entre 32 temas; ausência não é falsidade | Documento oficial/tela pública sem declaração de idade fictícia. |

## Histórico verificável e manutenção

- 08/11/2026: muitas páginas-base registram atualização nessa data.
- 24/11/2026: recent changes registra novos regimes em governo, parlamento, eleições, guerra, cidadania, cargos e partidos.
- 27/11/2026: Forms of Government e equivalente TR explicitam sucessão do candidato a PM dentro do mesmo partido quando líder não elegível, sem eleição nova na transição.
- 30/11/2026: consulta desta auditoria. HTML em cache às vezes mantém rodapé 24 nov enquanto API de revisões informa 27 nov; usar revid/timestamp da API para controle.

Nas revisões futuras: consultar recent changes desde o último revid; reler páginas alteradas e dependências; atualizar registro e testes; preservar versão anterior com status Desatualizado. Não repetir toda a Wiki por padrão. Revisar resumos/cálculos/aulas que dependem do registro, inclusive FAQ e vídeos.

## Inventário e limites de cobertura

114 entradas no namespace principal, 66 destinos canônicos incluindo 2 páginas iniciais e 64 páginas de conteúdo em 32 pares TR/EN; 48 entradas redirecionam. Todas 114 URLs foram recuperadas. As 32 bases inglesas foram lidas e analisadas; 2 iniciais enumeradas; traduções TR e rotas PT foram rastreadas, com checagens numéricas pontuais, sem revisão linguística independente integral dos 32 pares. Cobertura de leitura integral declarada 34/66=51,5% dos destinos ou 32/64=50% dos corpo sidi o má ticos; 100% dos 32 temas canônicos em inglês.21 categorias enumeradas (sete PT vazias na API). API all images retornou 0 arquivos; isso não comprova ausência de imagens externas ou de interface.

O jogo abriu com declaração de idade. Não escolhi uma idade pelo proprietário e não acedi a contas privadas. Nenhum comunicado oficial mais recente foi localizado na busca pública feita; isso não demonstra que não existam comunicados internos.

| Página canônica | URL consultada | Rodapé observado |
| --- | --- | --- |
| Ana say fa | https://wiki.diplomacia.com.tr/wiki/Anasayfa | Say fa en son 18.44,24 Kasım 2026 tari hin de değiştir il di. |
| Arayüz Reh be ri | https://wiki.diplomacia.com.tr/wiki/Aray%C3%BCz_Rehberi | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Ateşkes | https://wiki.diplomacia.com.tr/wiki/Ate%C5%9Fkes | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Badges & Achievements | https://wiki.diplomacia.com.tr/wiki/Conquistas_%26_Medalhas | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Barracks | https://wiki.diplomacia.com.tr/wiki/Quartel | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Basın ve Gaze te ler | https://wiki.diplomacia.com.tr/wiki/Makale_Yazma | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Bağış & Para Transferi | https://wiki.diplomacia.com.tr/wiki/Ba%C4%9F%C4%B1%C5%9F_%26_Transfer | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Başlangıç Bölgesi | https://wiki.diplomacia.com.tr/wiki/Ba%C5%9Flang%C4%B1%C3%A7_B%C3%B6lgesi | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Başlangıç Görevleri | https://wiki.diplomacia.com.tr/wiki/Ba%C5%9Flang%C4%B1%C3%A7_G%C3%B6revleri | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Bec eri Sistemi | https://wiki.diplomacia.com.tr/wiki/Aktif_Beceriler | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Bina lar & Alt yapı | https://wiki.diplomacia.com.tr/wiki/Binalar | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Bi rim ler & Sil ah lar | https://wiki.diplomacia.com.tr/wiki/Birimler_%26_Silahlar | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Building & Managing Factories | https://wiki.diplomacia.com.tr/wiki/Criar_e_Gerenciar_F%C3%A1brica | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Buildings & Infrastructure | https://wiki.diplomacia.com.tr/wiki/Constru%C3%A7%C3%B5es_%26_Infraestrutura | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Bölgenin El Değiştir me si | https://wiki.diplomacia.com.tr/wiki/B%C3%B6lgenin_El_De%C4%9Fi%C5%9Ftirmesi | Say fa en son 18.44,24 Kasım 2026 tari hin de değiştir il di. |
| Cabinet | https://wiki.diplomacia.com.tr/wiki/Gabinete | Say fa en son 18.44,24 Kasım 2026 tari hin de değiştir il di. |
| Ceasefire | https://wiki.diplomacia.com.tr/wiki/Cessar-fogo | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Citizenship | https://wiki.diplomacia.com.tr/wiki/Cidadania | Say fa en son 18.44,24 Kasım 2026 tari hin de değiştir il di. |
| Class System | https://wiki.diplomacia.com.tr/wiki/Sistema_de_Classe | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Daily Routine | https://wiki.diplomacia.com.tr/wiki/Rotinas_Di%C3%A1rias | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Donations & Money Transfers | https://wiki.diplomacia.com.tr/wiki/Doa%C3%A7%C3%A3o_%26_Transfer%C3%AAncia | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Elections | https://wiki.diplomacia.com.tr/wiki/Elei%C3%A7%C3%B5es | Say fa en son 18.44,24 Kasım 2026 tari hin de değiştir il di. |
| Fabrika Kurma ve Yönetimi | https://wiki.diplomacia.com.tr/wiki/Fabrikalar | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Fabrika Türleri | https://wiki.diplomacia.com.tr/wiki/Fabrika_T%C3%BCrleri | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Factory Types | https://wiki.diplomacia.com.tr/wiki/Tipos_de_F%C3%A1brica | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Forms of Government | https://wiki.diplomacia.com.tr/wiki/Forms_of_Government | Say fa en son 14.15,27 Kasım 2026 tari hin de değiştir il di. |
| Günlük Rut in ler | https://wiki.diplomacia.com.tr/wiki/G%C3%BCnl%C3%BCk_Rutinler | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Harita & Eyal et ler | https://wiki.diplomacia.com.tr/wiki/Harita_%26_Eyaletler | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| How Provinces Change Hands | https://wiki.diplomacia.com.tr/wiki/Quando_uma_Prov%C3%ADncia_Muda_de_Dono | Say fa en son 18.44,24 Kasım 2026 tari hin de değiştir il di. |
| Interface Guide | https://wiki.diplomacia.com.tr/wiki/Guia_de_Interface | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Kab in e | https://wiki.diplomacia.com.tr/wiki/Kabine | Say fa en son 18.44,24 Kasım 2026 tari hin de değiştir il di. |
| Kayıt & Giriş | https://wiki.diplomacia.com.tr/wiki/Kay%C4%B1t_%26_Giri%C5%9F | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Kur all ar | https://wiki.diplomacia.com.tr/wiki/Kurallar | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Kışla | https://wiki.diplomacia.com.tr/wiki/K%C4%B1%C5%9Fla | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Level System | https://wiki.diplomacia.com.tr/wiki/Sistema_de_N%C3%ADvel | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Main Page | https://wiki.diplomacia.com.tr/wiki/P%C3%A1gina_Principal | Say fa en son 18.44,24 Kasım 2026 tari hin de değiştir il di. |
| Map & Provinces | https://wiki.diplomacia.com.tr/wiki/Mapa_%26_Prov%C3%ADncias | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Market | https://wiki.diplomacia.com.tr/wiki/Mercado | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| O yun cu Pro fili | https://wiki.diplomacia.com.tr/wiki/Profil_Bilgileri | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Parlamento | https://wiki.diplomacia.com.tr/wiki/Parlamento | Say fa en son 18.44,24 Kasım 2026 tari hin de değiştir il di. |
| Parliament | https://wiki.diplomacia.com.tr/wiki/Parlamento_pt | Say fa en son 18.44,24 Kasım 2026 tari hin de değiştir il di. |
| Pas if Bec eri ler | https://wiki.diplomacia.com.tr/wiki/Pasif_Beceriler | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Passive Skills | https://wiki.diplomacia.com.tr/wiki/Habilidades_Passivas | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Paz ar | https://wiki.diplomacia.com.tr/wiki/Pazar_%28Market%29 | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Player Profile | https://wiki.diplomacia.com.tr/wiki/Perfil_do_Jogador | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Political Parties | https://wiki.diplomacia.com.tr/wiki/Partidos_Pol%C3%ADticos | Say fa en son 18.44,24 Kasım 2026 tari hin de değiştir il di. |
| Press & Newspapers | https://wiki.diplomacia.com.tr/wiki/Imprensa_e_Jornais | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Registration & Login | https://wiki.diplomacia.com.tr/wiki/Cadastro_%26_Login | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Roz et ler & Başarımlar | https://wiki.diplomacia.com.tr/wiki/Rozetler | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Rules | https://wiki.diplomacia.com.tr/wiki/Regras | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Savaş Me kaniği | https://wiki.diplomacia.com.tr/wiki/Sava%C5%9F_Mekani%C4%9Fi | Say fa en son 18.44,24 Kasım 2026 tari hin de değiştir il di. |
| Se vi ye Sistemi | https://wiki.diplomacia.com.tr/wiki/Seviye | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Se yah at | https://wiki.diplomacia.com.tr/wiki/Seyahat | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Seçimler | https://wiki.diplomacia.com.tr/wiki/Se%C3%A7imler | Say fa en son 18.44,24 Kasım 2026 tari hin de değiştir il di. |
| Si ya si Parti ler | https://wiki.diplomacia.com.tr/wiki/Siyasi_Partiler | Say fa en son 18.44,24 Kasım 2026 tari hin de değiştir il di. |
| Skill System | https://wiki.diplomacia.com.tr/wiki/Sistema_de_Habilidades | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Starter Quests | https://wiki.diplomacia.com.tr/wiki/Miss%C3%B5es_Iniciais | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Starting Province | https://wiki.diplomacia.com.tr/wiki/Regi%C3%A3o_Inicial | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Sınıf Sistemi | https://wiki.diplomacia.com.tr/wiki/S%C4%B1n%C4%B1flar | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Travel | https://wiki.diplomacia.com.tr/wiki/Viagem | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Units & Weapons | https://wiki.diplomacia.com.tr/wiki/Unidades_%26_Armas | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Vatan daşlık | https://wiki.diplomacia.com.tr/wiki/Vatanda%C5%9Fl%C4%B1k | Say fa en son 18.44,24 Kasım 2026 tari hin de değiştir il di. |
| War Mechanics | https://wiki.diplomacia.com.tr/wiki/Mec%C3%A2nica_de_Guerra | Say fa en son 18.44,24 Kasım 2026 tari hin de değiştir il di. |
| Work System | https://wiki.diplomacia.com.tr/wiki/Sistema_de_Trabalho | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
| Yönetim Biçimleri | https://wiki.diplomacia.com.tr/wiki/Y%C3%B6netim_Bi%C3%A7imleri | Say fa en son 14.15,27 Kasım 2026 tari hin de değiştir il di. |
| Çalışma Sistemi | https://wiki.diplomacia.com.tr/wiki/Calisma_Sistemi | Say fa en son 00.04,8 Kasım 2026 tari hin de değiştir il di. |
