-- Season totals cover the regular season only; postseason lines stay in the game-level tables.
CREATE VIEW batting_season AS
    SELECT b.player_id, YEAR(g.game_date) AS season, COUNT(*) AS g,
        SUM(b.pa) AS pa, SUM(b.ab) AS ab, SUM(b.r) AS r, SUM(b.h) AS h,
        SUM(b.doubles) AS doubles, SUM(b.triples) AS triples, SUM(b.hr) AS hr, SUM(b.rbi) AS rbi,
        SUM(b.bb) AS bb, SUM(b.ibb) AS ibb, SUM(b.hbp) AS hbp, SUM(b.so) AS so,
        SUM(b.sh) AS sh, SUM(b.sf) AS sf, SUM(b.sb) AS sb, SUM(b.cs) AS cs, SUM(b.gdp) AS gdp,
        SUM(b.h + b.doubles + 2 * b.triples + 3 * b.hr) AS tb
    FROM batting_game b
    JOIN game g ON g.game_pk = b.game_pk
    WHERE g.game_type = 'R'
    GROUP BY b.player_id, season;

CREATE VIEW pitching_season AS
    SELECT p.player_id, YEAR(g.game_date) AS season, COUNT(*) AS g,
        SUM(p.started) AS gs, SUM(p.win) AS w, SUM(p.loss) AS l, SUM(p.save) AS sv,
        SUM(p.outs_recorded) AS outs, SUM(p.batters_faced) AS bf,
        SUM(p.h) AS h, SUM(p.hr) AS hr, SUM(p.r) AS r, SUM(p.er) AS er,
        SUM(p.bb) AS bb, SUM(p.so) AS so, SUM(p.hbp) AS hbp,
        ROUND(27 * SUM(p.er) / SUM(p.outs_recorded), 2) AS era,
        ROUND(3 * SUM(p.h + p.bb) / SUM(p.outs_recorded), 2) AS whip
    FROM pitching_game p
    JOIN game g ON g.game_pk = p.game_pk
    WHERE g.game_type = 'R'
    GROUP BY p.player_id, season;

CREATE VIEW team_season AS
    SELECT t.team_id, YEAR(g.game_date) AS season, COUNT(*) AS g,
        SUM(t.runs > opp.runs) AS w,
        SUM(t.runs < opp.runs) AS l,
        SUM(t.runs) AS rs,
        SUM(opp.runs) AS ra
    FROM team_game t
    JOIN team_game opp ON opp.game_pk = t.game_pk AND opp.team_id <> t.team_id
    JOIN game g ON g.game_pk = t.game_pk
    WHERE g.game_type = 'R'
    GROUP BY t.team_id, season;

-- Rule 6: a batter needs at least 100 at-bats in the season to be ranked.
CREATE VIEW batting_leaderboard AS
    SELECT s.season, s.player_id, p.first_name, p.last_name,
        s.g, s.pa, s.ab, s.h, s.hr, s.rbi, s.bb, s.so,
        ROUND(s.h / s.ab, 3) AS avg,
        ROUND((s.h + s.bb + s.hbp) / (s.ab + s.bb + s.hbp + s.sf), 3) AS obp,
        ROUND(s.tb / s.ab, 3) AS slg,
        ROUND((s.h + s.bb + s.hbp) / (s.ab + s.bb + s.hbp + s.sf) + s.tb / s.ab, 3) AS ops
    FROM batting_season s
    JOIN player p ON p.player_id = s.player_id
    WHERE s.ab >= 100;

CREATE VIEW game_result AS
    SELECT g.game_pk, g.game_date, YEAR(g.game_date) AS season, g.game_type,
        g.home_team_id, g.away_team_id, h.runs AS home_score, a.runs AS away_score
    FROM game g
    JOIN team_game h ON h.game_pk = g.game_pk AND h.team_id = g.home_team_id
    JOIN team_game a ON a.game_pk = g.game_pk AND a.team_id = g.away_team_id;
