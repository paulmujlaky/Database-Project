# Data collection

Bun + TypeScript scripts that build the project's CSVs in `data/clean/`. Everything under `data/` except this folder is gitignored, so each teammate generates the data locally.

```powershell
cd data/scripts
bun install
bun run collect                 # every step, in order
bun run collect spotrac players # selected steps only
```

Seasons and game types live in `src/config.ts`. Downloads are cached in `data/raw/`; delete a cached file to fetch it again. The full Statcast download takes roughly an hour.

Spotrac blocks automated requests, so its pages are saved by hand as `data/spotrac/raw/<season>_<team-slug>.md` (plus `<season>_league.md`) and the `spotrac` step parses them.

## Steps

| Step | Source | Output |
| --- | --- | --- |
| teams | MLB Stats API | `teams.csv` |
| games | MLB Stats API schedule | `games.csv` |
| statcast | Baseball Savant | `pitches_<season>.csv`, `plate_appearances_<season>.csv`, `pitch_types.csv` |
| retrosheet | Retrosheet + Chadwick register | `batting_game.csv`, `pitching_game.csv`, `line_scores.csv`, `team_game_totals.csv`, `rosters.csv` |
| spotrac | Saved Spotrac pages | `contracts.csv`, `team_payrolls.csv` |
| players | MLB Stats API + Chadwick register | `players.csv`, `player_id_map.csv` |
| validate | Generated CSVs | Key, foreign key and business rule report |

All ids are MLB ids (`player_id`, `team_id`, `game_pk`). `rosters.csv` holds players who appeared in a game for that team and season. `contracts.player_id` is NULL when a Spotrac name can't be resolved to a unique MLB id.

## Loading into MySQL

Files have a header row, comma separators, `"` quoting, `\N` for NULL, `0`/`1` booleans and ISO dates.

```sql
LOAD DATA LOCAL INFILE 'data/clean/games.csv' INTO TABLE game
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 LINES;
```

## Attribution

The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at "www.retrosheet.org".

MLB Stats API and Baseball Savant data are copyright MLB Advanced Media, L.P. and used here for non-commercial, educational purposes.
