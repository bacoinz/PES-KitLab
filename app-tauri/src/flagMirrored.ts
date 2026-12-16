/** Pack flags whose picture is stored the wrong way round (checked by eye): shown and edited the right way, saved as they were. */
const C = 'Competitions\\', T = 'Teams\\'
export const MIRRORED = new Set([
  ...['Belgian Super Cup', 'Brasileiro', 'Bundesliga', 'Chilean Primera Division', 'Copa America_', 'Copa Argentina', 'Copa Chile', 'Copa Colombia', 'Copa del Rey', 'Copa do Brasil',
    'Copa Libertadores', 'Copa Libertadores Final', 'Coppa Italia', 'Coupe de France', 'Croky Cup', 'Danish Superliga', 'EFL\\Championship', 'Eredivisie', 'FIFA Club World Cup', 'FIFA Club World Cup_',
    'FIFA World Cup', 'FIFA World Cup Final', 'FIFA World Cup_', 'International Champions Cup', 'Johan Cruijff Schaal', 'Jupiler Pro League', 'KNVB Beker', 'LaLiga', 'LaLiga Smartbank', 'Liga 1_Movistar',
    'Liga BetPlay Dimayor', 'Liga NOS', 'Premier League', 'Raiffeisen Super League', 'Russian Cup', 'Russian Premier League', 'Russian Super Cup', 'SPFL', 'Super Lig', 'Supercopa Argentina',
    'Supercopa China', 'Superliga Argentina', 'Superliga Colombiana', 'Supertaca Candido de Oliveira', 'Swiss Cup', 'Taca de Portugal', 'Trophee des Champions', 'Turkish Cup', 'Turkish Super Cup',
    'UEFA Champions League', 'UEFA Champions League Final', 'UEFA Champions League Final_Paris', 'UEFA Europa League', 'UEFA Euro_'].map((n) => C + n),
  ...['Brazil\\ACG', 'Brazil\\Athletico Paranaense', 'Brazil\\CAM', 'Brazil\\Chapecoense', 'Brazil\\Corinthians', 'Brazil\\CRB', 'Brazil\\Cruzeiro', 'Brazil\\Cuiabá', 'Brazil\\Flamengo', 'Brazil\\Goiás',
    'Brazil\\Internacional', 'Brazil\\Operario PR', 'Brazil\\RB Bragantino', 'Brazil\\Remo', 'Brazil\\Vila Nova', 'Denmark\\København', 'England\\Arsenal', 'England\\Crystal Palace', 'England\\Southampton',
    'Germany\\Dortmund', 'Germany\\Dortmund\\UCL', 'Germany\\Hertha', 'Germany\\Koln', 'Germany\\Mainz 05', 'Germany\\Paderborn', 'Germany\\Stuttgart', 'Netherlands\\Vitesse', 'Netherlands\\Waalwijk',
    'NT\\Belgium', 'NT\\Brasil', 'NT\\Colombia', 'NT\\England', 'NT\\France', 'NT\\Germany', 'NT\\Hungary', 'NT\\Sweden', 'Scotland\\Aberdeen', 'Scotland\\Rangers',
    'Spain\\Barcelona', 'Spain\\Extremadura', 'Spain\\Fuenlabrada', 'Spain\\Oviedo', 'Spain\\SD Huesca', 'Spain\\Valladolid', 'Spain\\Villarreal'].map((n) => T + n)
])
