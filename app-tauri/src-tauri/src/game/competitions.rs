//! The competitions of the game as the Sider names them. `SleeveBadge\map.txt` and `referee\map_competitions.txt` give each one a folder
//! name (`eng1` / `ENG1`, `lib` / `Libertadores`, `FWC` / `WC`…): this table joins the spellings and gives readable names. It also
//! fixes the referee kit sets: one set per competition, team id `REFEREE_BASE + 1 + index`.

pub const INTL_NATIONAL: &str = "Competições internacionais (seleções)";
pub const INTL_CLUBS: &str = "Competições internacionais (clubes)";

pub struct Comp {
    /// Folder name in `SleeveBadge` (also the order.ini group of a kit).
    pub code: &'static str,
    /// Other spellings used by the referee map.
    pub alias: &'static [&'static str],
    pub name: &'static str,
    /// Category of the referee sets list: the two international ones, then the countries.
    pub group: &'static str,
    /// The game has its own referee textures for this competition (`referee_EU_1`…`4`, `referee_ACL_1`…`4`): four more kits.
    pub variant: Option<&'static str>,
}

const fn c(code: &'static str, alias: &'static [&'static str], name: &'static str, group: &'static str) -> Comp { Comp { code, alias, name, group, variant: None } }

pub const COMPS: &[Comp] = &[
    c("FWC", &["WC"], "Campeonato do Mundo", INTL_NATIONAL),
    c("FWCq", &[], "Qualificação para o Mundial", INTL_NATIONAL),
    Comp { code: "Euro", alias: &["EURO"], name: "Campeonato da Europa", group: INTL_NATIONAL, variant: Some("EU") },
    c("Euroq", &[], "Qualificação para o Europeu", INTL_NATIONAL),
    c("CopaAmerica", &[], "Copa América", INTL_NATIONAL),
    c("AFC", &[], "Taça da Ásia (AFC)", INTL_NATIONAL),
    c("CAF", &[], "Taça das Nações Africanas", INTL_NATIONAL),
    c("FP", &[], "Jogos de preparação", INTL_NATIONAL),
    c("UCL", &[], "Liga dos Campeões", INTL_CLUBS),
    c("UEL", &[], "Liga Europa", INTL_CLUBS),
    c("USC", &[], "Supertaça Europeia", INTL_CLUBS),
    c("FCWC", &["CWC"], "Mundial de Clubes", INTL_CLUBS),
    c("lib", &["Libertadores"], "Copa Libertadores", INTL_CLUBS),
    Comp { code: "ACL", alias: &[], name: "Liga dos Campeões da Ásia", group: INTL_CLUBS, variant: Some("ACL") },
    c("eng1", &[], "Premier League", "Inglaterra"),
    c("eng2", &[], "Championship", "Inglaterra"),
    c("engc", &[], "FA Cup", "Inglaterra"),
    c("engsc", &["ENGS"], "Community Shield", "Inglaterra"),
    c("spa1", &["SPA"], "La Liga", "Espanha"),
    c("spa2", &[], "Segunda División", "Espanha"),
    c("spac", &[], "Copa del Rey", "Espanha"),
    c("spasc", &["SPAS"], "Supercopa de España", "Espanha"),
    c("ita1", &["ITA"], "Serie A", "Itália"),
    c("ita2", &[], "Serie B", "Itália"),
    c("itac", &[], "Coppa Italia", "Itália"),
    c("itasc", &["ITAS"], "Supercoppa Italiana", "Itália"),
    c("ger", &["GER"], "Bundesliga", "Alemanha"),
    c("ger2", &[], "2. Bundesliga", "Alemanha"),
    c("gerc", &[], "DFB-Pokal", "Alemanha"),
    c("gersc", &[], "DFL-Supercup", "Alemanha"),
    c("fra1", &["FRA"], "Ligue 1", "França"),
    c("fra2", &[], "Ligue 2", "França"),
    c("frac", &[], "Coupe de France", "França"),
    c("frasc", &[], "Trophée des Champions", "França"),
    c("ned", &[], "Eredivisie", "Países Baixos"),
    c("nedc", &[], "KNVB Beker", "Países Baixos"),
    c("nedsc", &[], "Johan Cruyff Schaal", "Países Baixos"),
    c("por", &[], "Liga Portugal", "Portugal"),
    c("porc", &[], "Taça de Portugal", "Portugal"),
    c("porsc", &[], "Supertaça de Portugal", "Portugal"),
    c("bel", &[], "Jupiler Pro League", "Bélgica"),
    c("belc", &[], "Taça da Bélgica", "Bélgica"),
    c("belsc", &[], "Supertaça da Bélgica", "Bélgica"),
    c("rus", &["RUS"], "Liga Premier da Rússia", "Rússia"),
    c("rusc", &[], "Taça da Rússia", "Rússia"),
    c("russc", &[], "Supertaça da Rússia", "Rússia"),
    c("sco", &[], "Scottish Premiership", "Escócia"),
    c("Scoc", &[], "Scottish Cup", "Escócia"),
    c("den", &[], "Superliga Dinamarquesa", "Dinamarca"),
    c("denc", &[], "Taça da Dinamarca", "Dinamarca"),
    c("gre", &["GRE"], "Super League da Grécia", "Grécia"),
    c("grec", &[], "Taça da Grécia", "Grécia"),
    c("tur", &["TUR"], "Süper Lig", "Turquia"),
    c("turc", &[], "Taça da Turquia", "Turquia"),
    c("chl", &[], "Primera División do Chile", "Chile"),
    c("chlc", &[], "Copa Chile", "Chile"),
    c("mls", &[], "MLS", "EUA"),
    c("arg", &["ARG"], "Liga Profesional", "Argentina"),
    c("argc", &[], "Copa Argentina", "Argentina"),
    c("argsc", &[], "Supercopa Argentina", "Argentina"),
    c("bra1", &["BRA"], "Brasileirão Série A", "Brasil"),
    c("bra2", &[], "Brasileirão Série B", "Brasil"),
    c("brac", &[], "Copa do Brasil", "Brasil"),
    c("col", &[], "Liga BetPlay", "Colômbia"),
    c("colc", &[], "Copa Colômbia", "Colômbia"),
    c("colsc", &[], "Superliga Colombiana", "Colômbia"),
    c("jap", &["JAP"], "J1 League", "Japão"),
    c("japc", &[], "Copa do Imperador", "Japão"),
    c("japsc", &[], "Supercopa do Japão", "Japão"),
    c("KSA", &[], "Saudi Pro League", "Arábia Saudita"),
    c("KSAc", &[], "Taça do Rei (Arábia Saudita)", "Arábia Saudita"),
    c("KSAsc", &[], "Supertaça Saudita", "Arábia Saudita"),
];

/// First referee set id is `REFEREE_BASE + 1`.
pub const REFEREE_BASE: u32 = 990000;

/// The competition of a code or alias, whatever the case.
pub fn find(name: &str) -> Option<&'static Comp> {
    COMPS.iter().find(|x| x.code.eq_ignore_ascii_case(name) || x.alias.iter().any(|a| a.eq_ignore_ascii_case(name)))
}

/// The competition of a referee set (team id).
pub fn of_referee_set(team_id: u32) -> Option<&'static Comp> {
    team_id.checked_sub(REFEREE_BASE + 1).and_then(|i| COMPS.get(i as usize))
}

/// Readable label of a group code for the pickers: "Inglaterra · Premier League", "Liga dos Campeões".
pub fn label(code: &str) -> String {
    match find(code) {
        Some(x) if x.group == INTL_NATIONAL || x.group == INTL_CLUBS => x.name.to_string(),
        Some(x) => format!("{} · {}", x.group, x.name),
        None => code.to_string(),
    }
}

/// Position in the list (the order of the pickers): known competitions first, in table order.
pub fn rank(code: &str) -> usize {
    COMPS.iter().position(|x| x.code.eq_ignore_ascii_case(code) || x.alias.iter().any(|a| a.eq_ignore_ascii_case(code))).unwrap_or(COMPS.len())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn names_are_unique_and_aliases_resolve() {
        let mut names: Vec<&str> = COMPS.iter().map(|x| x.name).collect();
        names.sort();
        let n = names.len();
        names.dedup();
        assert_eq!(n, names.len(), "two competitions share a name");
        assert_eq!(find("ENG1").map(|x| x.name), Some("Premier League"));
        assert_eq!(find("Libertadores").map(|x| x.code), Some("lib"));
        assert_eq!(find("wc").map(|x| x.code), Some("FWC"));
        assert_eq!(of_referee_set(REFEREE_BASE + 1).map(|x| x.code), Some("FWC"));
        assert!(of_referee_set(REFEREE_BASE).is_none());
        assert_eq!(label("UCL"), "Liga dos Campeões");
        assert_eq!(label("por"), "Portugal · Liga Portugal");
    }
}
