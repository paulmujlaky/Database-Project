-- Batting Value per Million (BVM)
-- Kristopher Marte

USE baseball;

-- calculate estimated offensive production for each player and season
CREATE OR REPLACE VIEW bvm_batting_production AS

SELECT b.player_id,
       b.season,
       b.pa,
       b.ab,
       b.h,
       b.bb,
       b.hr,
       b.rbi,
       b.tb,
       b.ab + b.bb AS opportunities,

       -- basic Runs Created formula
       1.000000 * (b.h + b.bb) * b.tb
           / NULLIF(b.ab + b.bb, 0) AS runs_created

FROM batting_season b;

-- an MLB wide offensive baseline for each season
CREATE OR REPLACE VIEW bvm_league_baseline AS

SELECT season,
       SUM(opportunities) AS league_opportunities,
       SUM(runs_created) AS league_runs_created,

       SUM(runs_created) / SUM(opportunities) AS league_rc_per_opportunity

FROM bvm_batting_production
WHERE opportunities > 0
GROUP BY season;

-- now calculating batting value relative to annual payroll.
CREATE OR REPLACE VIEW bvm_player_value AS

SELECT b.player_id,
       b.season,
       b.pa,
       b.ab,
       b.h,
       b.bb,
       b.hr,
       b.rbi,
       b.tb,
       b.opportunities,
       b.runs_created,

       l.league_rc_per_opportunity,

       -- expected production from an average hitter with equal opportunities
       b.opportunities * l.league_rc_per_opportunity
           AS expected_runs_created,

       b.runs_created
           - (b.opportunities * l.league_rc_per_opportunity)
           AS runs_above_average,

       s.annual_payroll,
       s.service_years,
       s.pay_class,

       -- offensive production above average per million dollars
       1000000.0 * (
           b.runs_created
           - (b.opportunities * l.league_rc_per_opportunity)
       ) / s.annual_payroll AS bvm

FROM bvm_batting_production b

JOIN bvm_league_baseline l
    ON b.season = l.season

JOIN player_salary s
    ON b.player_id = s.player_id
    AND b.season = s.season

WHERE b.ab >= 100
AND s.annual_payroll > 0;

-- identify the teams each hitter appeared for during the regular season.
CREATE OR REPLACE VIEW bvm_batting_teams AS

SELECT DISTINCT b.player_id,
                YEAR(g.game_date) AS season,
                t.team_id,
                t.abbreviation
FROM batting_game b
JOIN game g
    ON b.game_pk = g.game_pk
JOIN team t
    ON b.team_id = t.team_id
WHERE g.game_type = 'R';

-- the views above rescan every game per query, so RefreshBVM() stores their results after each import
CREATE TABLE bvm_season (

    player_id INT,
    season SMALLINT UNSIGNED,

    pay_class VARCHAR(12),
    service_years TINYINT UNSIGNED,
    annual_payroll INT UNSIGNED NOT NULL,

    pa SMALLINT UNSIGNED NOT NULL,
    ab SMALLINT UNSIGNED NOT NULL,
    h SMALLINT UNSIGNED NOT NULL,
    bb SMALLINT UNSIGNED NOT NULL,
    hr SMALLINT UNSIGNED NOT NULL,
    rbi SMALLINT UNSIGNED NOT NULL,
    tb SMALLINT UNSIGNED NOT NULL,
    batting_avg DECIMAL(4, 3),
    obp DECIMAL(4, 3),
    slg DECIMAL(4, 3),
    ops DECIMAL(5, 3),

    opportunities SMALLINT UNSIGNED NOT NULL,
    runs_created DOUBLE NOT NULL,
    expected_runs_created DOUBLE NOT NULL,
    runs_above_average DOUBLE NOT NULL,
    bvm DOUBLE NOT NULL,

    PRIMARY KEY (player_id, season),
    INDEX (season, bvm),

    FOREIGN KEY (player_id) REFERENCES player (player_id)

);

-- every team a hitter appeared for, qualified or not
CREATE TABLE bvm_season_team (

    player_id INT,
    season SMALLINT UNSIGNED,
    team_id INT,

    PRIMARY KEY (player_id, season, team_id),
    INDEX (team_id, season),

    FOREIGN KEY (player_id) REFERENCES player (player_id),
    FOREIGN KEY (team_id) REFERENCES team (team_id)

);


DELIMITER $$

CREATE PROCEDURE RefreshBVM()
BEGIN

    DELETE FROM bvm_season_team;
    DELETE FROM bvm_season;

    INSERT INTO bvm_season_team (player_id, season, team_id)
    SELECT player_id, season, team_id
    FROM bvm_batting_teams;

    INSERT INTO bvm_season
    SELECT v.player_id,
           v.season,
           v.pay_class,
           v.service_years,
           v.annual_payroll,
           v.pa,
           v.ab,
           v.h,
           v.bb,
           v.hr,
           v.rbi,
           v.tb,
           b.avg,
           b.obp,
           b.slg,
           b.ops,
           v.opportunities,
           v.runs_created,
           v.expected_runs_created,
           v.runs_above_average,
           v.bvm
    FROM bvm_player_value v
    JOIN batting_leaderboard b
        ON v.player_id = b.player_id
        AND v.season = b.season;

END$$

DELIMITER ;

-- combining the stored BVM results with player details
CREATE VIEW bvm_leaderboard AS

SELECT s.player_id,
       s.season,
       p.first_name,
       p.last_name,
       p.primary_position AS position,
       t.teams,

       s.pay_class,
       s.service_years,
       s.annual_payroll,
       s.pa,
       s.ab,
       s.h,
       s.bb,
       s.hr,
       s.rbi,
       s.tb,
       s.batting_avg,
       s.obp,
       s.slg,
       s.ops,

       s.opportunities,
       s.runs_created,
       s.expected_runs_created,
       s.runs_above_average,
       s.bvm

FROM bvm_season s

JOIN player p
    ON s.player_id = p.player_id

-- combine team associations before joining to avoid duplicate rankings
LEFT JOIN (
    SELECT st.player_id,
           st.season,
           GROUP_CONCAT(
               t.abbreviation ORDER BY t.abbreviation SEPARATOR '/'
           ) AS teams
    FROM bvm_season_team st
    JOIN team t
        ON st.team_id = t.team_id
    GROUP BY st.player_id, st.season
) t
    ON s.player_id = t.player_id
    AND s.season = t.season;

-- stored procedure for filtering the BVM leaderboard

DELIMITER $$

CREATE PROCEDURE GetBVMLeaderboard(
    IN p_season SMALLINT UNSIGNED,
    IN p_team_id INT,
    IN p_position VARCHAR(3),
    IN p_pay_class VARCHAR(12),
    IN p_min_payroll BIGINT,
    IN p_limit INT
)
BEGIN

    -- prevent requests for an invalid number of results
    IF p_limit IS NULL OR p_limit < 1 OR p_limit > 500 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Limit must be between 1 and 500';
    END IF;

    SELECT l.*
    FROM bvm_leaderboard l
    WHERE l.season = p_season

    -- include traded players without duplicating their season totals
    AND (
        p_team_id IS NULL
        OR EXISTS (
            SELECT 1
            FROM bvm_season_team t
            WHERE t.player_id = l.player_id
            AND t.season = l.season
            AND t.team_id = p_team_id
        )
    )

    AND (p_position IS NULL OR l.position = p_position)
    AND (p_pay_class IS NULL OR l.pay_class = p_pay_class)
    AND (p_min_payroll IS NULL OR l.annual_payroll >= p_min_payroll)

    ORDER BY l.bvm DESC, l.player_id
    LIMIT p_limit;

END$$

DELIMITER ;

-- register the first version of our metric
INSERT INTO metric (name, version, description)
VALUES ('BVM', 1, 'Batting Value per Million measures estimated runs created above the season average per million dollars of adjusted payroll. Requires at least 100 at-bats and complete positive adjusted payroll.');
