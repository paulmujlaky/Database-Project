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

LOAD DATA LOCAL INFILE 'data/clean/games.csv' INTO TABLE game
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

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

LOAD DATA LOCAL INFILE 'data/clean/contracts.csv' INTO TABLE contract
    FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
    IGNORE 1 LINES;

SHOW WARNINGS;

SELECT 'team' AS loaded, COUNT(*) AS row_count FROM team
    UNION ALL SELECT 'player', COUNT(*) FROM player
    UNION ALL SELECT 'player_id_map', COUNT(*) FROM player_id_map
    UNION ALL SELECT 'roster', COUNT(*) FROM roster
    UNION ALL SELECT 'game', COUNT(*) FROM game
    UNION ALL SELECT 'team_game', COUNT(*) FROM team_game
    UNION ALL SELECT 'line_score', COUNT(*) FROM line_score
    UNION ALL SELECT 'event_type', COUNT(*) FROM event_type
    UNION ALL SELECT 'pitch_type', COUNT(*) FROM pitch_type
    UNION ALL SELECT 'plate_appearance', COUNT(*) FROM plate_appearance
    UNION ALL SELECT 'pitch', COUNT(*) FROM pitch
    UNION ALL SELECT 'batting_game', COUNT(*) FROM batting_game
    UNION ALL SELECT 'pitching_game', COUNT(*) FROM pitching_game
    UNION ALL SELECT 'team_payroll', COUNT(*) FROM team_payroll
    UNION ALL SELECT 'contract', COUNT(*) FROM contract;
