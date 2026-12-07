# Database Project

A MySQL database of MLB 2023–2025 and a web app ranking hitters by Batting Value per Million (BVM): batting runs above average per $1M of adjusted payroll.

![ER diagram](docs/er-diagram.png)

## Setup

Requires MySQL 8+ and Bun. With the CSVs in `data/clean/`:

```sh
bash setup.sh
```

This rebuilds the `baseball` database in about a minute. It connects as root and prompts for the password; set `MYSQL_USER` or `MYSQL_PWD` to change that.

To rebuild the CSVs from their sources (about an hour), run `bun install` and `bun run collect` in `data/scripts`.

## Run

```sh
bun install
bun run dev
```

Open http://localhost:5173. The API (port 3001) uses `DATABASE_URL`, default `mysql://root@127.0.0.1:3306/baseball`.

## BVM

```text
RC = (H + BB) × TB ÷ (AB + BB)
BVM = 1,000,000 × (RC − expected RC) ÷ adjusted payroll
```

Expected RC applies the league's runs-per-chance rate to the player's chances. Hitters need 100 at-bats. Compare within a pay class.

```sql
CALL GetBVMLeaderboard(2025, NULL, NULL, 'veteran', NULL, 10);
```

## Attribution

The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at "www.retrosheet.org".

MLB Stats API and Baseball Savant data are copyright MLB Advanced Media, L.P. WAR is from FanGraphs and salaries are from Spotrac. All are used for non-commercial, educational purposes.
