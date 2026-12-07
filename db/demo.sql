USE baseball;

SET @season = (SELECT MAX(YEAR(game_date)) FROM game);

SELECT CONCAT(first_name, ' ', last_name) AS ops_leader, season, pa, hr, avg, obp, slg, ops FROM batting_leaderboard
    WHERE season = @season
    ORDER BY ops DESC
    LIMIT 5;

SET @player = (SELECT player_id FROM batting_leaderboard WHERE season = @season ORDER BY ops DESC LIMIT 1);

SELECT CONCAT(p.first_name, ' ', p.last_name) AS player, s.season, t.abbreviation AS team, s.g, s.pa, s.hr, s.rbi, c.payroll_salary AS salary FROM batting_season s
    JOIN player p ON p.player_id = s.player_id
    JOIN roster r ON r.player_id = s.player_id AND r.season = s.season
    JOIN team t ON t.team_id = r.team_id
    LEFT JOIN payroll_player pp ON pp.player_id = s.player_id AND pp.season = s.season AND pp.team_id = r.team_id
    LEFT JOIN contract c ON c.season = pp.season AND c.team_id = pp.team_id AND c.spotrac_name = pp.spotrac_name
    WHERE s.player_id = @player
    ORDER BY s.season;

SET @game = (SELECT game_pk FROM game WHERE game_type = 'W' ORDER BY game_date DESC LIMIT 1);

SELECT g.game_date AS world_series_final, t.abbreviation AS team, GROUP_CONCAT(l.runs ORDER BY l.inning SEPARATOR ' ') AS innings, tg.runs AS r, tg.hits AS h, tg.errors AS e FROM team_game tg
    JOIN game g ON g.game_pk = tg.game_pk
    JOIN team t ON t.team_id = tg.team_id
    JOIN line_score l ON l.game_pk = tg.game_pk AND l.team_id = tg.team_id
    WHERE tg.game_pk = @game
    GROUP BY tg.game_pk, tg.team_id
    ORDER BY tg.team_id = g.home_team_id;

INSERT INTO metric (name, version, description)
    VALUES ('Demo Value', 1, 'Placeholder to show the framework');

SET @metric = LAST_INSERT_ID();

INSERT INTO metric_component (metric_id, component, weight)
    VALUES (@metric, 'xwoba', 0.6), (@metric, 'barrel_rate', 0.3), (@metric, 'whiff_rate', -0.1);

UPDATE metric_component
    SET weight = 0.5
    WHERE metric_id = @metric AND component = 'xwoba';

DELETE FROM metric_component
    WHERE metric_id = @metric AND component = 'whiff_rate';

INSERT INTO metric (name, version, description)
    VALUES ('Demo Value', 2, 'Second version of the same metric');

INSERT INTO comparison (name)
    VALUES ('Sluggers');

SET @comparison = LAST_INSERT_ID();

INSERT INTO comparison_player (comparison_id, player_id)
    SELECT @comparison, player_id FROM batting_leaderboard
    WHERE season = @season
    ORDER BY hr DESC
    LIMIT 2;

UPDATE comparison
    SET name = 'Top sluggers'
    WHERE comparison_id = @comparison;

DELETE FROM comparison
    WHERE comparison_id = @comparison;

SELECT table_name AS audited_table, action, row_key, old_value, new_value FROM audit_log
    ORDER BY audit_id;
