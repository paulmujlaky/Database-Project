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
./setup.sh
```

This drops and rebuilds the `baseball` database.

## Player value

`db/war_value.sql` compares each player's WAR to their salary:

- `war_price`: dollars per WAR each season, from players with 6+ service years.
- `player_value`: expected WAR, surplus dollars and value ratio per player and season (salary $600k+).

Compare players within one `pay_class` (`pre-arb`, `arbitration`, `veteran`):

```sql
SELECT * FROM player_value WHERE pay_class = 'veteran' ORDER BY surplus_dollars DESC LIMIT 10;
```

## Attribution

The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at "www.retrosheet.org".

MLB Stats API and Baseball Savant data are copyright MLB Advanced Media, L.P. WAR is from FanGraphs and salaries are from Spotrac. All are used for non-commercial, educational purposes.
