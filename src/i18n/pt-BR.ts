import type { Dictionary } from "./types.ts";

export const ptBR: Dictionary = {
  appName: "Campo Minado",
  subtitle: "Treinando Campo Minado",
  source: "Código",
  description: "Treinando Campo Minado. Aberturas justas, tabuleiros sem chute e jogo quieto no computador e no celular.",
  modes: {
    beginner: "Iniciante",
    intermediate: "Intermediário",
    expert: "Avançado",
    noguess: "Sem Chute",
  },
  lessons: {
    beginner:
      "Trabalhe a fronteira. Um 1 ao lado de uma só casa desconhecida é mina; marcada, as outras vizinhas desse 1 abrem.",
    intermediate:
      "Procure o 1-2-1. O 2 entre dois 1s força a casa à frente do 2; o conjunto compartilhado se subtrai e as laterais abrem.",
    expert:
      "Bordas longas cedem a subconjuntos. Se as casas de um número cabem todas nas de outro, a diferença já está decidida.",
    noguess:
      "Cada casa segue de contagem e subtração de conjuntos na fronteira. Um 50/50 aqui é conta inacabada, não cara ou coroa.",
  },
  mines: "Minas",
  mine: "Mina",
  time: "Tempo",
  restart: "Reiniciar",
  open: "Abrir",
  flag: "Bandeira",
  tool: "Ferramenta de toque",
  best: "Melhor",
  noBest: "—",
  winOne: "vitória",
  winMany: "vitórias",
  youWin: "Limpo. Toda casa segura está aberta.",
  youLose: "A mina destacada explodiu. Bandeiras riscadas estavam erradas.",
  generating: "Montando um tabuleiro sem chute…",
  generateFail: "Sem tabuleiro justo a partir dessa abertura. Tente outra casa.",
  mute: "Silenciar",
  unmute: "Som",
  language: "Idioma",
  controls: "Clique direito ou toque longo marca. Toque um número satisfeito para abrir as vizinhas.",
  ready: "A primeira abertura é uma clareira segura: essa casa e as oito vizinhas ficam sem mina.",
  hidden: "oculta",
  empty: "vazia",
  exploded: "mina explodida",
  wrongFlag: "bandeira errada",
  flagged: "marcada",
  cellWhere: "Linha {row}, coluna {col}",
  guideTitle: "Como jogar",
  guideGameTitle: "O jogo",
  guideGame:
    "Abra casas. O número conta as minas que a tocam. Um 1 com uma só vizinha fechada prova que ali está a mina; marcada, as outras vizinhas fechadas de um 1 ao lado são seguras.",
  guideTrainTitle: "O que treina",
  guideTrain:
    "Contagem local, subtração de conjuntos sobrepostos na fronteira e recusa do cara ou coroa. O modo Sem Chute só entra se cada casa restante seguir dessas regras.",
  guidePracticeTitle: "Como praticar",
  guidePractice:
    "Iniciante treina a fronteira. Intermediário treina o 1-2-1. Avançado treina bordas longas e subconjuntos. Sem Chute tira todo 50/50.",
};
