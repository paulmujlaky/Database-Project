CREATE TABLE team (

    team_id INT,
    abbreviation VARCHAR(3) NOT NULL,
    name VARCHAR(50) NOT NULL,
    league CHAR(2) NOT NULL,
    division VARCHAR(7) NOT NULL,

    PRIMARY KEY (team_id),
    UNIQUE (abbreviation),
    UNIQUE (name),

    CHECK (league IN ('AL', 'NL')),
    CHECK (division IN ('East', 'Central', 'West'))

);

CREATE TABLE player (

    player_id INT,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    bats CHAR(1),
    throws CHAR(1),
    primary_position VARCHAR(3),
    birth_date DATE,

    PRIMARY KEY (player_id),

    CHECK (bats IN ('L', 'R', 'S')),
    CHECK (throws IN ('L', 'R', 'S'))

);

-- Unique external ids keep every source id resolving to exactly one player (rule 1).
CREATE TABLE player_id_map (

    player_id INT,
    retro_id VARCHAR(8),
    bbref_id VARCHAR(9),
    fangraphs_id VARCHAR(12),

    PRIMARY KEY (player_id),
    UNIQUE (retro_id),
    UNIQUE (bbref_id),
    UNIQUE (fangraphs_id),

    FOREIGN KEY (player_id) REFERENCES player (player_id)

);

CREATE TABLE roster (

    player_id INT,
    team_id INT,
    season SMALLINT UNSIGNED,

    PRIMARY KEY (player_id, team_id, season),

    FOREIGN KEY (player_id) REFERENCES player (player_id),
    FOREIGN KEY (team_id) REFERENCES team (team_id)

);

CREATE TABLE game (

    game_pk INT,
    game_date DATE NOT NULL,
    game_type CHAR(1) NOT NULL,
    doubleheader_game TINYINT UNSIGNED NOT NULL,
    home_team_id INT NOT NULL,
    away_team_id INT NOT NULL,

    PRIMARY KEY (game_pk),

    FOREIGN KEY (home_team_id) REFERENCES team (team_id),
    FOREIGN KEY (away_team_id) REFERENCES team (team_id),

    CHECK (game_type IN ('R', 'F', 'D', 'L', 'W')),
    CHECK (doubleheader_game <= 2),
    CHECK (home_team_id <> away_team_id)

);

CREATE TABLE team_game (

    game_pk INT,
    team_id INT,
    runs TINYINT UNSIGNED NOT NULL,
    hits TINYINT UNSIGNED NOT NULL,
    errors TINYINT UNSIGNED NOT NULL,
    left_on_base TINYINT UNSIGNED NOT NULL,

    PRIMARY KEY (game_pk, team_id),

    FOREIGN KEY (game_pk) REFERENCES game (game_pk),
    FOREIGN KEY (team_id) REFERENCES team (team_id)

);

CREATE TABLE line_score (

    game_pk INT,
    team_id INT,
    inning TINYINT UNSIGNED,
    runs TINYINT UNSIGNED NOT NULL,

    PRIMARY KEY (game_pk, team_id, inning),

    FOREIGN KEY (game_pk, team_id) REFERENCES team_game (game_pk, team_id),

    CHECK (inning >= 1)

);

CREATE TABLE event_type (

    event VARCHAR(40),
    is_pa BOOLEAN NOT NULL,
    is_ab BOOLEAN NOT NULL,
    is_on_base BOOLEAN NOT NULL,
    is_strikeout BOOLEAN NOT NULL,
    bases TINYINT UNSIGNED NOT NULL,

    PRIMARY KEY (event),

    CHECK (bases <= 4)

);

CREATE TABLE pitch_type (

    pitch_type VARCHAR(2),
    name VARCHAR(30) NOT NULL,

    PRIMARY KEY (pitch_type)

);

CREATE TABLE plate_appearance (

    game_pk INT,
    at_bat_number SMALLINT UNSIGNED,
    batter_id INT NOT NULL,
    pitcher_id INT NOT NULL,
    inning TINYINT UNSIGNED NOT NULL,
    inning_half VARCHAR(6) NOT NULL,
    outs TINYINT UNSIGNED NOT NULL,
    event VARCHAR(40),
    batter_side CHAR(1) NOT NULL,
    pitcher_hand CHAR(1) NOT NULL,

    PRIMARY KEY (game_pk, at_bat_number),

    FOREIGN KEY (game_pk) REFERENCES game (game_pk),
    FOREIGN KEY (batter_id) REFERENCES player (player_id),
    FOREIGN KEY (pitcher_id) REFERENCES player (player_id),
    FOREIGN KEY (event) REFERENCES event_type (event),

    CHECK (inning >= 1),
    CHECK (inning_half IN ('top', 'bottom')),
    CHECK (outs <= 2),
    CHECK (batter_side IN ('L', 'R')),
    CHECK (pitcher_hand IN ('L', 'R'))

);

CREATE TABLE pitch (

    game_pk INT,
    at_bat_number SMALLINT UNSIGNED,
    pitch_number TINYINT UNSIGNED,
    pitch_type VARCHAR(2),
    release_speed DECIMAL(4, 1),
    spin_rate SMALLINT UNSIGNED,
    zone TINYINT UNSIGNED,
    balls TINYINT UNSIGNED NOT NULL,
    strikes TINYINT UNSIGNED NOT NULL,
    description VARCHAR(30) NOT NULL,

    launch_speed DECIMAL(4, 1),
    launch_angle DECIMAL(4, 1),
    hit_distance SMALLINT UNSIGNED,
    batted_ball_type VARCHAR(11),
    xba DECIMAL(4, 3),
    xwoba DECIMAL(4, 3),

    plate_x DECIMAL(6, 3),
    plate_z DECIMAL(6, 3),
    pfx_x DECIMAL(5, 3),
    pfx_z DECIMAL(5, 3),

    woba_value DECIMAL(4, 3),
    woba_denom TINYINT UNSIGNED,
    delta_run_exp DECIMAL(5, 3),
    bat_speed DECIMAL(4, 1),
    swing_length DECIMAL(4, 1),

    PRIMARY KEY (game_pk, at_bat_number, pitch_number),

    FOREIGN KEY (game_pk, at_bat_number) REFERENCES plate_appearance (game_pk, at_bat_number),
    FOREIGN KEY (pitch_type) REFERENCES pitch_type (pitch_type),

    CHECK (zone BETWEEN 1 AND 14),
    CHECK (balls <= 3),
    CHECK (strikes <= 2),
    CHECK (batted_ball_type IN ('ground_ball', 'line_drive', 'fly_ball', 'popup'))

);

-- team_id is in the key because a player can appear for both teams in a resumed suspended game.
CREATE TABLE batting_game (

    game_pk INT,
    player_id INT,
    team_id INT,
    batting_order TINYINT UNSIGNED,
    batting_sequence TINYINT UNSIGNED,

    pa TINYINT UNSIGNED NOT NULL,
    ab TINYINT UNSIGNED NOT NULL,
    r TINYINT UNSIGNED NOT NULL,
    h TINYINT UNSIGNED NOT NULL,
    doubles TINYINT UNSIGNED NOT NULL,
    triples TINYINT UNSIGNED NOT NULL,
    hr TINYINT UNSIGNED NOT NULL,
    rbi TINYINT UNSIGNED NOT NULL,
    sh TINYINT UNSIGNED NOT NULL,
    sf TINYINT UNSIGNED NOT NULL,
    hbp TINYINT UNSIGNED NOT NULL,
    bb TINYINT UNSIGNED NOT NULL,
    ibb TINYINT UNSIGNED NOT NULL,
    so TINYINT UNSIGNED NOT NULL,
    sb TINYINT UNSIGNED NOT NULL,
    cs TINYINT UNSIGNED NOT NULL,
    gdp TINYINT UNSIGNED NOT NULL,

    PRIMARY KEY (game_pk, player_id, team_id),

    FOREIGN KEY (game_pk, team_id) REFERENCES team_game (game_pk, team_id),
    FOREIGN KEY (player_id) REFERENCES player (player_id),

    CHECK (batting_order BETWEEN 1 AND 9),
    CHECK (h <= ab),
    CHECK (doubles + triples + hr <= h),
    CHECK (ibb <= bb)

);

CREATE TABLE pitching_game (

    game_pk INT,
    player_id INT,
    team_id INT,
    pitching_sequence TINYINT UNSIGNED NOT NULL,

    outs_recorded TINYINT UNSIGNED NOT NULL,
    batters_faced TINYINT UNSIGNED NOT NULL,
    h TINYINT UNSIGNED NOT NULL,
    doubles TINYINT UNSIGNED NOT NULL,
    triples TINYINT UNSIGNED NOT NULL,
    hr TINYINT UNSIGNED NOT NULL,
    r TINYINT UNSIGNED NOT NULL,
    er TINYINT UNSIGNED NOT NULL,
    bb TINYINT UNSIGNED NOT NULL,
    ibb TINYINT UNSIGNED NOT NULL,
    so TINYINT UNSIGNED NOT NULL,
    hbp TINYINT UNSIGNED NOT NULL,
    wild_pitches TINYINT UNSIGNED NOT NULL,
    balks TINYINT UNSIGNED NOT NULL,

    started BOOLEAN NOT NULL,
    finished BOOLEAN NOT NULL,
    complete_game BOOLEAN NOT NULL,
    win BOOLEAN NOT NULL,
    loss BOOLEAN NOT NULL,
    save BOOLEAN NOT NULL,

    PRIMARY KEY (game_pk, player_id, team_id),
    UNIQUE (game_pk, team_id, pitching_sequence),

    FOREIGN KEY (game_pk, team_id) REFERENCES team_game (game_pk, team_id),
    FOREIGN KEY (player_id) REFERENCES player (player_id),

    CHECK (er <= r),
    CHECK (doubles + triples + hr <= h),
    CHECK (ibb <= bb)

);

CREATE TABLE team_payroll (

    season SMALLINT UNSIGNED,
    team_id INT,
    avg_age DECIMAL(3, 1),
    total_payroll INT UNSIGNED,
    active_payroll INT UNSIGNED,
    injured_payroll INT UNSIGNED,
    retained_payroll INT UNSIGNED,
    buried_payroll INT UNSIGNED,

    PRIMARY KEY (season, team_id),

    FOREIGN KEY (team_id) REFERENCES team (team_id)

);

-- One row per name on a team's Spotrac page; player_id is NULL when the name could not be matched, so the key uses the name.
CREATE TABLE payroll_player (

    season SMALLINT UNSIGNED,
    team_id INT,
    spotrac_name VARCHAR(60) COLLATE utf8mb4_0900_as_cs, -- Spotrac lists different players whose names differ only by accents
    player_id INT,

    service_years TINYINT UNSIGNED,
    service_days TINYINT UNSIGNED,
    minor_options TINYINT UNSIGNED,
    contract_status VARCHAR(40),

    PRIMARY KEY (season, team_id, spotrac_name),

    FOREIGN KEY (team_id) REFERENCES team (team_id),
    FOREIGN KEY (player_id) REFERENCES player (player_id)

);

-- entry numbers a name's rows on one page, e.g. an active salary plus dead money from an earlier deal.
CREATE TABLE contract (

    season SMALLINT UNSIGNED,
    team_id INT,
    spotrac_name VARCHAR(60) COLLATE utf8mb4_0900_as_cs,
    entry TINYINT UNSIGNED,

    roster_status VARCHAR(14) NOT NULL,
    note VARCHAR(100),
    position VARCHAR(10),

    payroll_salary INT,
    payroll_salary_adjusted INT,
    base_salary INT,
    signing_bonus INT,

    PRIMARY KEY (season, team_id, spotrac_name, entry),

    FOREIGN KEY (season, team_id, spotrac_name) REFERENCES payroll_player (season, team_id, spotrac_name),

    CHECK (roster_status IN ('active', 'injured', 'personal_leave', 'suspended', 'dead_money', 'retained', 'minor'))

);
