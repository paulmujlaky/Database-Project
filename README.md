# Database Project

A MySQL database of MLB 2023–2025: games, pitches, players, contracts and WAR.

## Build the data

```sh
cd data/scripts
bun install
bun run collect              # every step, in order
bun run collect war validate # selected steps only
```

CSVs are written to `data/clean/` and downloads are cached in `data/raw/`; both are gitignored. The first Statcast download takes about an hour.


| Step | Source | Output |
| --- | --- | --- |
| teams, games | MLB Stats API | `teams.csv`, `games.csv` |
| statcast | Baseball Savant | `pitches_<season>.csv`, `plate_appearances_<season>.csv`, `pitch_types.csv` |
| retrosheet | Retrosheet | `batting_game.csv`, `pitching_game.csv`, `line_scores.csv`, `team_game_totals.csv`, `rosters.csv` |
| spotrac | Saved Spotrac pages | `contracts.csv`, `team_payrolls.csv` |
| players | MLB Stats API, Chadwick | `players.csv`, `player_id_map.csv` |
| war | FanGraphs | `player_war.csv` |
| validate | Generated CSVs | Key and rule checks |

## Load into MySQL

```sh
bash setup.sh
```

This drops and rebuilds the `baseball` database. A full rebuild requires all clean CSVs listed in `db/load.sql` (including `player_war.csv`) and the MySQL command-line client on your PATH.

## Player value

`db/war_value.sql` compares each player's WAR to their salary:

- `war_price`: dollars per WAR each season, from players with 6+ service years.
- `player_value`: expected WAR, surplus dollars and value ratio per player and season (salary $600k+).

Compare players within one `pay_class` (`pre-arb`, `arbitration`, `veteran`):

```sql
SELECT * FROM player_value WHERE pay_class = 'veteran' ORDER BY surplus_dollars DESC LIMIT 10;
```

## Batting Value per Million (BVM)

BVM v1 measures estimated batting runs above the MLB regular-season average per $1 million of adjusted payroll. A positive score means above-average production; a negative score means below average.

```text
Runs Created = (H + BB) * TB / (AB + BB)
BVM = 1000000 * (Runs Created - Expected Runs Created) / Adjusted Payroll
```

Expected Runs Created is (AB + BB) times the season-wide runs-per-opportunity rate. Players need at least 100 at-bats and a complete, positive adjusted payroll total across all teams. BVM measures hitting, not overall player value or take-home pay. Compare players within the same pay class to reduce salary-related bias.

`db/salary_views.sql` and `db/stat_calculations.sql` create the payroll and BVM views and register version 1. The stored procedure accepts season, team ID, position, pay class, minimum payroll, and result limit (1–500). Use `NULL` for optional filters.

```sql
CALL GetBVMLeaderboard(2025, NULL, NULL, 'veteran', 5000000, 10);
```

Team filters include players who appeared for that team; BVM remains a full-season statistic.

To install BVM on an existing populated `baseball` database and verify it (from the repository root, without rebuilding):

```sh
cat db/salary_views.sql db/stat_calculations.sql | mysql -h 127.0.0.1 -P 3306 -u root -p baseball
mysql -h 127.0.0.1 -P 3306 -u root -p -t baseball < db/stat_demo.sql
```

Use the full MySQL client path if needed.

## Web app

A Bun API in `backend/` and a React client in `frontend/`. Requires Bun and the `baseball` database running locally.

```sh
bun install
bun run dev
```

Open http://localhost:5173. The API runs on port 3001 and connects to `mysql://root@127.0.0.1:3306/baseball`; set `DATABASE_URL` to change it.

Comparisons (Compare page) and metric versions (Admin, linked from About) are the only editable data. Every change is recorded in `audit_log` by triggers and shown on the Admin page.

## Attribution

The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at "www.retrosheet.org".

MLB Stats API and Baseball Savant data are copyright MLB Advanced Media, L.P. WAR is from FanGraphs and salaries are from Spotrac. All are used for non-commercial, educational purposes.
