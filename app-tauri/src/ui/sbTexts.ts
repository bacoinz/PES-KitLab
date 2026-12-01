/**
 * Sample texts for the slots the game fills with text (team names, scores, stat rows, button labels…), by `scene:instance` or just
 * `instance`. Lists are used in order by the instances that are visible (rows of a table, buttons of a row…).
 */
const STATS = ['Posse de bola', 'Remates (à baliza)', 'Faltas (foras de jogo)', 'Pontapés de canto', 'Livres', 'Passes (Efetuados)', 'Cruzamentos', 'Recuperações', 'Entradas', 'Defesas']
const HOME = ['68%', '1 (0)', '2 (0)', '0', '1', '16 (14)', '1', '0', '0', '0']
const AWAY = ['32%', '0 (0)', '1 (0)', '0', '2', '6 (5)', '0', '0', '0', '0']
const PLAYERS = ['E. Martínez', 'T. Mings', 'E. Konsa', 'M. Cash', 'M. Targett', 'D. Luiz', 'R. Barkley', 'J. McGinn', 'J. Grealish', 'O. Watkins', 'Trézéguet']
const SUBS = ['32  Justin Heekeren', '33  Mattis Seghers', '66  Michiel Haentjens', '3  Lucas Hey', '27  Léo Pétrot', '2  Zoumana Keita', '50  Kaïs Barry', '6  Ludwig Augustinsson', '7  Ilay Camara']
const BUTTONS = ['Escolher Lados', 'Ajuda', 'Plano de Jogo', 'Repetição', 'Definições da Câmara', 'Definições de Sistema', 'Selecionar Equipa', 'Menu Principal']

export const SAMPLE: Record<string, string[]> = {
  // live scoreboard
  'game2d_score:teamName_home': ['AND'], 'game2d_score:teamName_away': ['AGF'],
  'game2d_score:teamScore_home': ['0'], 'game2d_score:teamScore_away': ['0'],
  // kick-off / goal bar and match card
  competitionName: ['Amigável'], 'game2d_scoreDemo:teamName_home': ['RSC Anderlecht'], 'game2d_scoreDemo:teamName_away': ['Aarhus GF'],
  'game2d_scoreDemo:score_home': ['0'], 'game2d_scoreDemo:score_away': ['0'],
  demoTitle_str: ['Amigável · Rose Park Stadium'],
  stadiumName: ['Rose Park Stadium'], 'game2d_matchCard:teamName_home': ['RSC Anderlecht'], 'game2d_matchCard:teamName_away': ['Aarhus GF'],
  'game2d_matchCard:teamName_right': ['Aarhus GF'], matchInfo: ['Amigável'],
  // notices
  text_headline: ['Cartão amarelo'], playerNameNumber_str: ['8  Romeo Amané'],
  'game2d_goal:text_title': ['Golo'], goal_item: ['Golos'], goal_value: ['1'], todaysGoal_item: ['Golos de hoje'], todaysGoal_value: ['1'],
  'game2d_memberChange:text_title': ['Substituição'], 'game2d_memberChange:playerName_in': ['M. Targett'], 'game2d_memberChange:playerName_out': ['T. Mings'],
  'game2d_stats:text_title': ['Estatísticas'], time_home: ['68%'], time_away: ['32%'],
  // player name plates
  'game2d_namePlateLeft:playerName': ['Adriano Bertaccini'], 'game2d_namePlateLeft:uniformNumber': ['91'],
  'game2d_namePlateRight:playerName': ['Janni Serra'], 'game2d_namePlateRight:uniformNumber': ['13'],
  message_str: ['Rotação nas Alas'],
  // penalties
  'game2d_pkScore:teamName_left': ['Cercle Brugge'], 'game2d_pkScore:teamName_right': ['Beijing Guoan'],
  'game2d_pkScore:score_left': ['0'], 'game2d_pkScore:score_right': ['0'],
  // lineup
  groupTeamName: ['RSC Anderlecht'], c_member: SUBS,
  // referee card
  commentary_item: ['Árbitro', 'Assistente 1'], commentary_value: ['Facundo Tello', 'Julio Fernández'],
  coverage_item: ['Assistente 2', '4º Árbitro'], coverage_value: ['Pablo González', 'Ariel Penel'],
  // plans, speed, kicker choice, set pieces
  'game2d_planLeft:plan': ['Plano de Jogo'], 'game2d_planLeft:formation': ['4-2-3-1'],
  'game2d_planRight:plan': ['Plano de Jogo'], 'game2d_planRight:formation': ['4-3-3'],
  text_L1: ['L1'], text_R1: ['R1'], text_R3_explaining: ['Velocidade do jogo'],
  'game2d_kickerSelect:headline': ['Escolher marcador'], 'game2d_kickerSelect:header_playerName': ['Jogador'], 'game2d_kickerSelect:header_value': ['Pontaria'],
  'game2d_kickerSelect:playerName': PLAYERS, 'game2d_kickerSelect:iconPosition': ['GR', 'DC', 'DC', 'DD', 'DE', 'MDC', 'MC', 'MC', 'EE', 'PL', 'ED'],
  'game2d_kickerSelect:abilityNumber': ['78', '81', '80', '76', '79', '84', '82', '80', '85', '83', '81'],
  text_indirectFreekick: ['Livre indireto'], goalDistance_item: ['Distância à baliza'], goalDistance_value: ['18 m'],
  numActions_item: ['Jogadas'], numActions_value: ['3'], description_item: ['Passe curto', 'Cruzamento', 'Remate', 'Passe longo', 'Finta', 'Combinação'],
  description_value: ['□', '○', '×', '△', 'R1', 'L1'],
  // results
  'resultTeamRecordPes:teamName_left': ['Cercle Brugge'], 'resultTeamRecordPes:teamName_right': ['Beijing Guoan'],
  'resultTeamRecordPes:itemName': STATS, valueHome: HOME, valueAway: AWAY, valueHome_score: ['0'], valueAway_score: ['0'],
  // pause menu
  matchState: ['Menu de Pausa'], listHeader: ['Estatísticas das Equipas'], listHeader_L1: ['L1'], listHeader_R1: ['R1'],
  'pauseMenuInfo:teamName_home': ['RSC Anderlecht'], 'pauseMenuInfo:teamName_away': ['Aarhus GF'],
  'pauseMenuInfo:score_home': ['0'], 'pauseMenuInfo:score_away': ['0'], 'pauseMenuInfo:time': ['10:54'],
  teamRecord_item: STATS, teamRecord_value_home: HOME, teamRecord_value_away: AWAY,
  stats_playerName: PLAYERS, stats_rating: ['7.0', '6.5', '6.0'], stats_uniformNumber: ['26', '2', '4', '18', '5', '6', '20', '7', '10', '11', '17'],
  itemName: BUTTONS,
}

/** Dark text goes on the light button plates. */
export const DARK = new Set(['itemName'])

/**
 * Text that is not centred white at 56 % of the box height (from the game's own screens): `left` aligns left, `color`, `k` is the font size
 * as a fraction of the box height, `px` a fixed size in screen px (for boxes much taller than their text), `weight` the font weight.
 * Looked up by `scene:name` first, then by `name`.
 */
export interface TextStyle { left?: boolean; color?: string; k?: number; px?: number; weight?: number }
export const STYLE: Record<string, TextStyle> = {
  c_member: { left: true, color: '#38e8d8', k: 0.5 },
  groupTeamName: { left: true, color: '#0b1d2a' },
  // pause menu and results: the game's rows are lighter and smaller than the box they sit in
  teamRecord_item: { k: 0.54, weight: 500 }, teamRecord_value_home: { k: 0.54, weight: 500 }, teamRecord_value_away: { k: 0.54, weight: 500 },
  stats_playerName: { left: true, k: 0.54, weight: 500 }, stats_rating: { k: 0.54, weight: 500 }, stats_uniformNumber: { k: 0.54, weight: 500 },
  itemName: { k: 0.5, weight: 500 },
  'resultTeamRecordPes:itemName': { k: 0.54, weight: 500 }, valueHome: { k: 0.54, weight: 500 }, valueAway: { k: 0.54, weight: 500 },
  'resultTeamRecordPes:teamName_left': { px: 30 }, 'resultTeamRecordPes:teamName_right': { px: 30 },
}
export const styleOf = (scene: string, name: string): TextStyle | undefined => STYLE[`${scene}:${name}`] ?? STYLE[name]
