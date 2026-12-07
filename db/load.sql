-- LOAD DATA LOCAL skips a row that breaks a constraint and only warns, so SHOW WARNINGS lists any rejected rows.

LOAD DATA LOCAL INFILE 'data/clean/teams.csv' INTO TABLE team
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

LOAD DATA LOCAL INFILE 'data/clean/players.csv' INTO TABLE player
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

LOAD DATA LOCAL INFILE 'data/clean/player_id_map.csv' INTO TABLE player_id_map
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

LOAD DATA LOCAL INFILE 'data/clean/rosters.csv' INTO TABLE roster
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

-- season and scores stay in the CSV for validation; the schema derives them from game_date and team_game.
LOAD DATA LOCAL INFILE 'data/clean/games.csv' INTO TABLE game
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES
    (game_pk, game_date, @season, game_type, doubleheader_game, home_team_id, away_team_id, @home_score, @away_score);

SHOW WARNINGS;

LOAD DATA LOCAL INFILE 'data/clean/team_game_totals.csv' INTO TABLE team_game
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

LOAD DATA LOCAL INFILE 'data/clean/line_scores.csv' INTO TABLE line_score
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

LOAD DATA LOCAL INFILE 'data/clean/pitch_types.csv' INTO TABLE pitch_type
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

LOAD DATA LOCAL INFILE 'data/clean/plate_appearances_2023.csv' INTO TABLE plate_appearance
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

LOAD DATA LOCAL INFILE 'data/clean/plate_appearances_2024.csv' INTO TABLE plate_appearance
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

LOAD DATA LOCAL INFILE 'data/clean/plate_appearances_2025.csv' INTO TABLE plate_appearance
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

LOAD DATA LOCAL INFILE 'data/clean/pitches_2023.csv' INTO TABLE pitch
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

LOAD DATA LOCAL INFILE 'data/clean/pitches_2024.csv' INTO TABLE pitch
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

LOAD DATA LOCAL INFILE 'data/clean/pitches_2025.csv' INTO TABLE pitch
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

LOAD DATA LOCAL INFILE 'data/clean/batting_game.csv' INTO TABLE batting_game
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

LOAD DATA LOCAL INFILE 'data/clean/pitching_game.csv' INTO TABLE pitching_game
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

LOAD DATA LOCAL INFILE 'data/clean/team_payrolls.csv' INTO TABLE team_payroll
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

CREATE TEMPORARY TABLE contract_staging (

    season SMALLINT UNSIGNED,
    team_id INT,
    player_id INT,
    spotrac_name VARCHAR(60) COLLATE utf8mb4_0900_as_cs,
    entry TINYINT UNSIGNED,

    roster_status VARCHAR(14),
    note VARCHAR(100),
    position VARCHAR(10),
    service_years TINYINT UNSIGNED,
    service_days TINYINT UNSIGNED,
    minor_options TINYINT UNSIGNED,
    contract_status VARCHAR(40),

    payroll_salary INT,
    payroll_salary_adjusted INT,
    base_salary INT,
    signing_bonus INT

);

LOAD DATA LOCAL INFILE 'data/clean/contracts.csv' INTO TABLE contract_staging
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

-- A name's extra rows (e.g. dead money) often leave these blank, so MAX keeps the filled-in value.
INSERT INTO payroll_player (season, team_id, spotrac_name, player_id, service_years, service_days, minor_options, contract_status)
    SELECT season, team_id, spotrac_name, MAX(player_id), MAX(service_years), MAX(service_days), MAX(minor_options), MAX(contract_status)
    FROM contract_staging
    GROUP BY season, team_id, spotrac_name;

INSERT INTO contract (season, team_id, spotrac_name, entry, roster_status, note, position, payroll_salary, payroll_salary_adjusted, base_salary, signing_bonus)
    SELECT season, team_id, spotrac_name, entry, roster_status, note, position, payroll_salary, payroll_salary_adjusted, base_salary, signing_bonus
    FROM contract_staging;

DROP TEMPORARY TABLE contract_staging;

LOAD DATA LOCAL INFILE 'data/clean/player_war.csv' INTO TABLE player_war
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

CALL RefreshBVM();

SELECT CONCAT(
    FORMAT((SELECT COUNT(*) FROM team), 0), ' teams, ',
    FORMAT((SELECT COUNT(*) FROM player), 0), ' players, ',
    FORMAT((SELECT COUNT(*) FROM game), 0), ' games, ',
    FORMAT((SELECT COUNT(*) FROM plate_appearance), 0), ' plate appearances, ',
    FORMAT((SELECT COUNT(*) FROM pitch), 0), ' pitches, ',
    FORMAT((SELECT COUNT(*) FROM contract), 0), ' contracts, ',
    FORMAT((SELECT COUNT(*) FROM player_war), 0), ' player WAR seasons') AS summary;
