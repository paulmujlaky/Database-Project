-- Batting Value per Million (BVM)
-- Kristopher Marte

USE baseball;

-- aggregate adjusted payroll by player and season
CREATE OR REPLACE VIEW bvm_salary_season AS

SELECT player_id, season,
       COUNT(*) AS contract_entries,
       COUNT(payroll_salary_adjusted) AS known_payroll_entries,
       COUNT(DISTINCT team_id) AS contract_teams,

       CASE
           WHEN COUNT(*) = COUNT(payroll_salary_adjusted)
           THEN SUM(payroll_salary_adjusted)
           ELSE NULL
       END AS annual_payroll,

       MAX(service_years) AS service_years,

       -- contract classification for consistent comparisons
       CASE
           WHEN MAX(contract_status = 'Veteran') = 1
               THEN 'veteran'
           WHEN MAX(contract_status LIKE 'arb%') = 1
               THEN 'arbitration'
           WHEN MAX(contract_status LIKE 'pre-arb%') = 1
               THEN 'pre-arb'
           WHEN MAX(service_years) >= 6
               THEN 'veteran'
           WHEN MAX(service_years) >= 3
               THEN 'arbitration'
           WHEN MAX(service_years) IS NOT NULL
               THEN 'pre-arb'
           ELSE 'unknown'
       END AS pay_class

FROM contract
WHERE player_id IS NOT NULL
GROUP BY player_id, season;
