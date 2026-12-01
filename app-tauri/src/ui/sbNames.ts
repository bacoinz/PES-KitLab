/** Readable names for the files, scenes and states of a scoreboard pack (the game's own names are technical). */

const FILES: Record<string, string> = {
  'general/game2d': 'Elementos do jogo (nomes, planos, mensagens…)',
  'general/pauseMenu': 'Menu de pausa',
  'general/gamePlan': 'Plano de jogo',
  'general/gameSimulation': 'Simulação',
  'general/gamePlanAnime': 'Plano de jogo (animação)',
  'licence/game2dPes': 'Marcador e avisos em jogo',
  'licence/game2dPesEnter': 'Entrada em campo, árbitro e formações',
  'licence/game2dPesPk': 'Penáltis',
  'licence/resultTeamRecordPes': 'Resultados e estatísticas finais',
  'licence/licenceTexturePes': 'Imagens partilhadas',
  'licence/game2dPesCompeWinner': 'Vencedor da competição',
  'licence/game2dPesLayout': 'Layout',
}

const ICONS: Record<string, string> = {
  cameraSetting: 'Definições da câmara', gamePlan: 'Plano de jogo', generalSetting: 'Definições do sistema', highlight: 'Destaques',
  operationList: 'Lista de controlos', replay: 'Repetição', sideSetting: 'Escolher lados', toTeamSelect: 'Selecionar equipa',
  toTopmenu: 'Menu principal', friend: 'Amigos', matchCancel: 'Cancelar jogo', playerRecord: 'Dados individuais de jogo',
  resultCoopMatch: 'Resultado cooperativo', shop: 'Loja', tacticsData: 'Dados táticos', toVersusMenu: 'Menu de confronto',
  usePlayerSelect: 'Escolher jogador', userList: 'Lista de utilizadores', userRating: 'Avaliação', proceed: 'Continuar',
}

const SCENES: Record<string, string> = {
  game2d_score: 'Marcador em jogo', game2d_scoreDemo: 'Marcador de arranque e golo', game2d_demoTitle: 'Apresentação do jogo',
  game2d_card: 'Aviso de cartão', game2d_goal: 'Aviso de golo', game2d_memberChange: 'Substituição', game2d_memberChangeDemo: 'Substituição (grande)',
  game2d_player: 'Ficha do jogador', game2d_stats: 'Estatísticas rápidas', game2d_commentary: 'Comentadores', game2d_matchCard: 'Cartão do jogo (árbitro)',
  game2d_memberFormation: 'Formação', game2d_pkScore: 'Marcador dos penáltis', resultTeamRecordPes: 'Resultados do jogo',
  pauseMenu_teamRecord: 'Pausa: estatísticas das equipas', pauseMenu_attackingArea: 'Pausa: áreas de ataque', pauseMenu_ballWinning: 'Pausa: áreas de roubo de bola',
  pauseMenu_playerStats: 'Pausa: estatísticas dos jogadores', pauseMenu_rollControll: 'Pausa: controlo de funções', pauseMenu_timeline: 'Pausa: linha do tempo',
  pauseMenuInfo: 'Pausa: informação', pauseMenuSelect3: 'Pausa: botões (3)', pauseMenuSelect4: 'Pausa: botões (4)',
  game2d_attackDefenceLevelLeft: 'Nível ataque/defesa (esquerda)', game2d_attackDefenceLevelRight: 'Nível ataque/defesa (direita)', game2d_chat: 'Chat',
  game2d_gameSpeed: 'Velocidade do jogo', game2d_inplayChat: 'Chat em jogo', game2d_kickerSelect: 'Escolher marcador', game2d_message: 'Mensagem (táticas)',
  game2d_namePlateCoop: 'Nome do jogador (cooperativo)', game2d_namePlateLeft: 'Nome do jogador (esquerda)', game2d_namePlateRight: 'Nome do jogador (direita)',
  game2d_pause: 'Aviso de pausa', game2d_planLeft: 'Plano de jogo (esquerda)', game2d_planRight: 'Plano de jogo (direita)', game2d_playerStats: 'Estatísticas do jogador',
  game2d_quickMemberChangeLeft: 'Substituição rápida (esquerda)', game2d_quickMemberChangeRight: 'Substituição rápida (direita)', game2d_rader: 'Radar',
  game2d_setPlayDisplay: 'Bolas paradas', game2dCompeWinner: 'Vencedor da competição',
}

const STATES: Record<string, string> = {
  show: 'a entrar', on: 'visível', hide: 'a sair', off: 'desligado', shortHide: 'saída curta', show_kickOff: 'entrada de arranque',
  transparent_show: 'a aparecer', transparent_on: 'visível', transparent_hide: 'a desaparecer', transparent_off: 'invisível',
}

/** `licence/game2dPes.bin` → "Marcador e avisos em jogo"; icons `general/matchMenuIcon_tex/matchMenuIcon_replay.bin` → "Ícone: Repetição". */
export function fileName(rel: string): string {
  const k = rel.replace(/\.bin$/, '')
  if (FILES[k]) return FILES[k]
  const m = /matchMenuIcon_(\w+)$/.exec(k)
  if (m) return 'Ícone: ' + (ICONS[m[1]] ?? m[1])
  return k.split('/').slice(-1)[0]
}
/** `a+b+c` is a screen the game composes from several scenes (the pause menu); it is named after its page. */
export const sceneName = (n: string): string => (n.includes('+') ? `${SCENES[n.split('+')[1]] ?? n} (completo)` : SCENES[n] ?? n)
export const stateName = (l: string): string => STATES[l] ?? STATES[l.replace(/^.*_(?=show|on|hide|off|shortHide)/, '')] ?? l
