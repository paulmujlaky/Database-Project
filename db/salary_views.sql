-- Batting Value per Million (BVM)
-- Kristopher Marte

USE baseball;

-- traded players have a row on each team's page, so pay is summed across teams
CREATE OR REPLACE VIEW player_salary AS

SELECT pp.player_id, c.season,
       SUM(c.payroll_salary) AS salary,

       -- BVM needs every entry's adjusted payroll, so a partial total stays NULL
       CASE
           WHEN COUNT(*) = COUNT(c.payroll_salary_adjusted)
           THEN SUM(c.payroll_salary_adjusted)
       END AS annual_payroll,

       MAX(pp.service_years) AS service_years,

       -- Spotrac's status beats service years: it catches Super Two arbitration and veterans signed from abroad
       CASE
           WHEN MAX(contract_status = 'Veteran') = 1 THEN 'veteran'
           WHEN MAX(contract_status LIKE 'arb%') = 1 THEN 'arbitration'
           WHEN MAX(contract_status LIKE 'pre-arb%') = 1 THEN 'pre-arb'
           WHEN MAX(service_years) >= 6 THEN 'veteran'
           WHEN MAX(service_years) >= 3 THEN 'arbitration'
           WHEN MAX(service_years) IS NOT NULL THEN 'pre-arb'
       END AS pay_class

FROM contract c
JOIN payroll_player pp
    ON pp.season = c.season
    AND pp.team_id = c.team_id
    AND pp.spotrac_name = c.spotrac_name
WHERE pp.player_id IS NOT NULL
GROUP BY pp.player_id, c.season;
