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

       SUM(runs_created)
           / NULLIF(SUM(opportunities), 0)
           AS league_rc_per_opportunity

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
       ) / NULLIF(s.annual_payroll, 0) AS bvm

FROM bvm_batting_production b

JOIN bvm_league_baseline l
    ON b.season = l.season

JOIN bvm_salary_season s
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

-- combining the BVM calculation with player details and traditional stats
CREATE OR REPLACE VIEW bvm_leaderboard AS

SELECT v.player_id,
       v.season,
       p.first_name,
       p.last_name,
       p.primary_position AS position,
       t.teams,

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
       b.avg AS batting_avg,
       b.obp,
       b.slg,
       b.ops,

       v.opportunities,
       v.runs_created,
       v.expected_runs_created,
       v.runs_above_average,
       v.bvm

FROM bvm_player_value v

JOIN player p
    ON v.player_id = p.player_id

JOIN batting_leaderboard b
    ON v.player_id = b.player_id
    AND v.season = b.season

-- combine team associations before joining to avoid duplicate rankings
LEFT JOIN (
    SELECT player_id,
           season,
           GROUP_CONCAT(
               abbreviation ORDER BY abbreviation SEPARATOR '/'
           ) AS teams
    FROM bvm_batting_teams
    GROUP BY player_id, season
) t
    ON v.player_id = t.player_id
    AND v.season = t.season;

-- stored procedure for filtering the BVM leaderboard
DROP PROCEDURE IF EXISTS GetBVMLeaderboard;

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
            FROM bvm_batting_teams t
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

-- register the first version of our metric without duplicate entries
INSERT INTO metric (name, version, description)
SELECT 'BVM', 1,
       'Batting Value per Million measures estimated runs created above the season average per million dollars of adjusted payroll. Requires at least 100 at-bats and complete positive adjusted payroll.'
WHERE NOT EXISTS (
    SELECT 1
    FROM metric
    WHERE name = 'BVM'
    AND version = 1
);
