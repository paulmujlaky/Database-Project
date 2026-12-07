-- Batting Value per Million (BVM) verification queries
-- Kristopher Marte

USE baseball;

-- verifying all calculated columns
SELECT *
FROM bvm_salary_season
ORDER BY season, player_id
LIMIT 10;

SELECT season, COUNT(*) AS PlayerSalaryRecords
FROM bvm_salary_season
GROUP BY season
ORDER BY season;

-- verify derek hill salary
SELECT p.first_name, p.last_name, s.*
FROM bvm_salary_season s
JOIN player p
    ON s.player_id = p.player_id
WHERE s.player_id = 656537
AND s.season = 2024;

-- verifying that qualifying hitters have a usable payroll amount
SELECT b.season,
       COUNT(*) AS QualifiedHittersWithSalary
FROM batting_season b
JOIN bvm_salary_season s
    ON b.player_id = s.player_id
    AND b.season = s.season
WHERE b.ab >= 100
AND s.annual_payroll > 0
GROUP BY b.season
ORDER BY b.season;

-- test on Aaron Judge (MVP) the goat
SELECT p.first_name,
       p.last_name,
       b.season,
       b.ab,
       b.h,
       b.bb,
       b.hr,
       b.tb,
       b.opportunities,
       ROUND(b.runs_created, 2) AS runs_created
FROM bvm_batting_production b
JOIN player p
    ON b.player_id = p.player_id
WHERE b.player_id = 592450
AND b.season = 2025;

-- test league baseline
SELECT season,
       league_opportunities,
       ROUND(league_runs_created, 2) AS league_runs_created,
       ROUND(league_rc_per_opportunity, 6) AS league_rc_per_opportunity
FROM bvm_league_baseline
ORDER BY season;

-- testing BVM calculation on Judge
SELECT p.first_name,
       p.last_name,
       v.season,
       v.ab,
       v.opportunities,
       ROUND(v.runs_created, 2) AS runs_created,
       ROUND(v.expected_runs_created, 2) AS expected_runs_created,
       ROUND(v.runs_above_average, 2) AS runs_above_average,
       v.annual_payroll,
       ROUND(v.bvm, 2) AS bvm
FROM bvm_player_value v
JOIN player p
    ON v.player_id = p.player_id
WHERE v.player_id = 592450
AND v.season = 2025;

-- testing the top 10 leaderboard
SELECT p.first_name,
       p.last_name,
       v.season,
       v.ab,
       v.hr,
       v.pay_class,
       v.annual_payroll,
       ROUND(v.runs_created, 2) AS runs_created,
       ROUND(v.runs_above_average, 2) AS runs_above_average,
       ROUND(v.bvm, 2) AS bvm
FROM bvm_player_value v
JOIN player p
    ON v.player_id = p.player_id
WHERE v.season = 2025
ORDER BY v.bvm DESC
LIMIT 10;

-- testing on Derek Hill
SELECT *
FROM bvm_batting_teams
WHERE player_id = 656537
AND season = 2024
ORDER BY abbreviation;

-- grouping all teams a player joined
SELECT player_id,
       season,
       GROUP_CONCAT(abbreviation ORDER BY abbreviation SEPARATOR '/') AS teams
FROM bvm_batting_teams
WHERE player_id = 656537
AND season = 2024
GROUP BY player_id, season;

-- testing final top 10 leaderboard
SELECT first_name,
       last_name,
       teams,
       position,
       pay_class,
       annual_payroll,
       hr,
       batting_avg,
       ops,
       ROUND(runs_above_average, 2) AS runs_above_average,
       ROUND(bvm, 2) AS bvm
FROM bvm_leaderboard
WHERE season = 2025
ORDER BY bvm_leaderboard.bvm DESC, player_id
LIMIT 10;

-- top 10 veterans
SELECT first_name,
       last_name,
       teams,
       annual_payroll,
       pay_class,
       ROUND(bvm, 2) AS bvm
FROM bvm_leaderboard
WHERE season = 2025
AND pay_class = 'veteran'
ORDER BY bvm_leaderboard.bvm DESC
LIMIT 10;

-- top 10 pre-arbitration hitters
SELECT first_name,
       last_name,
       teams,
       annual_payroll,
       pay_class,
       ROUND(bvm, 2) AS bvm
FROM bvm_leaderboard
WHERE season = 2025
AND pay_class = 'pre-arb'
ORDER BY bvm_leaderboard.bvm DESC
LIMIT 10;

-- highest batting efficiency among players with at least $5 million in payroll
SELECT first_name,
       last_name,
       player_id,
       teams,
       annual_payroll,
       ROUND(bvm, 2) AS bvm
FROM bvm_leaderboard
WHERE season = 2025
AND annual_payroll >= 5000000
ORDER BY bvm_leaderboard.bvm DESC
LIMIT 10;

SHOW CREATE PROCEDURE GetBVMLeaderboard;
-- top 10 hitters 2025
CALL GetBVMLeaderboard(2025, NULL, NULL, NULL, NULL, 10);

-- top 10 veterans
CALL GetBVMLeaderboard(2025, NULL, NULL, 'veteran', NULL, 10);

-- team and position filters
CALL GetBVMLeaderboard(2025, 133, '1B', NULL, NULL, 10);

-- minimum payroll and contract classification
CALL GetBVMLeaderboard(2025, NULL, NULL, 'veteran', 5000000, 10);

-- one row per player-season; expect no duplicates
SELECT player_id, season, COUNT(*) AS row_count
FROM bvm_leaderboard
GROUP BY player_id, season
HAVING COUNT(*) > 1;

SELECT season, COUNT(*) AS QualifiedHitters
FROM bvm_leaderboard
GROUP BY season
ORDER BY season;

-- verify the metric registration and its audit entry
SELECT *
FROM metric
WHERE name = 'BVM' AND version = 1;

SELECT *
FROM audit_log
WHERE table_name = 'metric'
AND new_value LIKE 'BVM v1:%';
