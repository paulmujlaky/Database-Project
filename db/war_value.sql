-- Two-way players get one row: the import adds their batting and pitching WAR together.
CREATE TABLE player_war (

    player_id INT,
    season SMALLINT UNSIGNED,
    war DECIMAL(4, 1) NOT NULL,

    PRIMARY KEY (player_id, season),

    FOREIGN KEY (player_id) REFERENCES player (player_id)

);

-- Traded players have a row on each team's page, so pay is summed across teams.
CREATE VIEW player_salary AS
    SELECT pp.player_id, c.season, SUM(c.payroll_salary) AS salary, MAX(pp.service_years) AS service_years,
        -- Spotrac's status beats service years: it catches Super Two arbitration and veterans signed from abroad.
        CASE
            WHEN MAX(contract_status = 'Veteran') = 1 THEN 'veteran'
            WHEN MAX(contract_status LIKE 'arb%') = 1 THEN 'arbitration'
            WHEN MAX(contract_status LIKE 'pre-arb%') = 1 THEN 'pre-arb'
            WHEN MAX(service_years) >= 6 THEN 'veteran'
            WHEN MAX(service_years) >= 3 THEN 'arbitration'
            WHEN MAX(service_years) IS NOT NULL THEN 'pre-arb'
        END AS pay_class
    FROM contract c
    JOIN payroll_player pp ON pp.season = c.season AND pp.team_id = c.team_id AND pp.spotrac_name = c.spotrac_name
    WHERE pp.player_id IS NOT NULL
    GROUP BY pp.player_id, c.season;

-- Only 6+ service years: younger players' pay is set by the CBA, not the open market.
CREATE VIEW war_price AS
    SELECT w.season, SUM(s.salary) / SUM(w.war) AS dollars_per_war
    FROM player_war w
    JOIN player_salary s ON s.player_id = w.player_id AND s.season = w.season
    WHERE s.service_years >= 6
    GROUP BY w.season;

-- Teams come from roster so dead-money payers are left out; age is as of June 30, baseball's season-age cutoff.
CREATE VIEW player_value AS
    SELECT w.season, w.player_id, p.first_name, p.last_name,
        r.teams, p.primary_position AS position,
        TIMESTAMPDIFF(YEAR, p.birth_date, CONCAT(w.season, '-06-30')) AS age,
        s.service_years, s.pay_class,
        w.war, s.salary, ROUND(wp.dollars_per_war) AS dollars_per_war,
        ROUND(s.salary / wp.dollars_per_war, 1) AS expected_war,
        ROUND(w.war * wp.dollars_per_war - s.salary) AS surplus_dollars,
        ROUND(w.war * wp.dollars_per_war / s.salary, 2) AS value_ratio
    FROM player_war w
    JOIN player p ON p.player_id = w.player_id
    JOIN player_salary s ON s.player_id = w.player_id AND s.season = w.season
    JOIN war_price wp ON wp.season = w.season
    LEFT JOIN (
        SELECT r.player_id, r.season, GROUP_CONCAT(t.abbreviation ORDER BY t.abbreviation SEPARATOR '/') AS teams
        FROM roster r
        JOIN team t ON t.team_id = r.team_id
        GROUP BY r.player_id, r.season
    ) r ON r.player_id = w.player_id AND r.season = w.season
    -- Below this, partial-season call-ups with a few days' pay make value_ratio meaningless.
    WHERE s.salary >= 600000;