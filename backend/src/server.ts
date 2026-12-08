import { SQL } from 'bun'

const sql = new SQL(process.env.DATABASE_URL ?? `mysql://root:${process.env.SQL_PASS}@127.0.0.1:3306/baseball`, {

	allowPublicKeyRetrieval: true, 	// MySQL 8's caching_sha2_password needs the server's RSA key on a non-TLS connection (local dev).

})

const port = Number(process.env.PORT ?? 3001)

type Request = Bun.BunRequest

interface Component {

	component: string
	weight: number

}

function optional(value: string | null) {

	return value ? value : null

}

async function leaderboard(request: Request) {

	const query = new URL(request.url).searchParams

	const season = Number(query.get('season') ?? 2025)
	const team = optional(query.get('team'))
	const position = optional(query.get('position'))
	const payClass = optional(query.get('payClass'))

	const [rows] = await sql`CALL GetBVMLeaderboard(${season}, ${team}, ${position}, ${payClass}, NULL, 500)`

	return Response.json(rows)

}

async function filters() {

	const seasons = await sql`SELECT DISTINCT season FROM team_season ORDER BY season DESC`
	const teams = await sql`SELECT team_id, abbreviation, name, league, division FROM team ORDER BY abbreviation`

	// The leaderboard view is slow to scan, and its position is the player's primary position.
	const positions = await sql`SELECT DISTINCT primary_position FROM player WHERE primary_position <> 'P' ORDER BY primary_position`

	return Response.json({

		seasons: seasons.map((row: { season: number }) => row.season),
		teams,
		positions: positions.map((row: { primary_position: string }) => row.primary_position)

	})

}

async function searchPlayers(request: Request) {

	const name = new URL(request.url).searchParams.get('q')?.trim() ?? ''

	if (name.length < 2) {

		return Response.json([])

	}

	const rows = await sql`
		SELECT p.player_id, p.first_name, p.last_name, p.primary_position,
			(SELECT t.abbreviation FROM roster r JOIN team t USING (team_id) WHERE r.player_id = p.player_id ORDER BY r.season DESC LIMIT 1) AS team
		FROM player p
		WHERE CONCAT(p.first_name, ' ', p.last_name) LIKE ${`%${name}%`}
		ORDER BY p.last_name, p.first_name
		LIMIT 20`

	return Response.json(rows)

}

async function player(request: Request) {

	const id = Number(request.params.id)

	const [bio] = await sql`SELECT player_id, first_name, last_name, bats, throws, primary_position, YEAR(birth_date) AS birth_year FROM player WHERE player_id = ${id}`

	if (!bio) {

		return Response.json({ error: 'Player not found' }, { status: 404 })

	}

	const seasons = await sql`
		SELECT r.season, r.teams, r.team_id, l.runs_above_average, s.annual_payroll, s.pay_class, w.war, l.bvm
		FROM (
			SELECT r.season, MAX(r.team_id) AS team_id, GROUP_CONCAT(DISTINCT t.abbreviation ORDER BY t.abbreviation SEPARATOR '/') AS teams
			FROM roster r JOIN team t USING (team_id)
			WHERE r.player_id = ${id}
			GROUP BY r.season
		) r
		LEFT JOIN bvm_season l ON l.player_id = ${id} AND l.season = r.season
		LEFT JOIN (SELECT * FROM player_salary WHERE player_id = ${id}) s ON s.season = r.season
		LEFT JOIN player_war w ON w.player_id = ${id} AND w.season = r.season
		ORDER BY r.season`

	// Joined to the query above, the season-totals view loses its player filter and scans every game.
	const batting = await sql`SELECT season, pa, hr, ops FROM batting_leaderboard WHERE player_id = ${id}`

	return Response.json({

		...bio,
		seasons: seasons.map((row: { season: number }) => ({ pa: null, hr: null, ops: null, ...row, ...batting.find((line: { season: number }) => line.season === row.season) }))

	})

}

async function teams() {

	return Response.json(await sql`SELECT * FROM team ORDER BY league, division, name`)

}

async function team(request: Request) {

	const id = Number(request.params.id)
	const season = Number(new URL(request.url).searchParams.get('season') ?? 2025)

	const [info] = await sql`SELECT * FROM team WHERE team_id = ${id}`

	if (!info) {

		return Response.json({ error: 'Team not found' }, { status: 404 })

	}

	const [record] = await sql`SELECT w, l, rs, ra FROM team_season WHERE team_id = ${id} AND season = ${season}`
	const [payroll] = await sql`SELECT total_payroll FROM team_payroll WHERE team_id = ${id} AND season = ${season}`

	const hitters = await sql`
		SELECT l.player_id, l.first_name, l.last_name, l.position, l.annual_payroll, l.ops, l.bvm
		FROM bvm_leaderboard l
		JOIN bvm_season_team t ON t.player_id = l.player_id AND t.season = l.season
		WHERE t.team_id = ${id} AND l.season = ${season}
		ORDER BY l.bvm DESC`

	return Response.json({ ...info, record: record ?? null, payroll: payroll?.total_payroll ?? null, hitters })

}

async function games(request: Request) {

	const date = new URL(request.url).searchParams.get('date')

	const rows = await sql`
		SELECT g.game_pk, g.game_type, g.home_score, g.away_score, h.abbreviation AS home, a.abbreviation AS away
		FROM game_result g
		JOIN team h ON h.team_id = g.home_team_id
		JOIN team a ON a.team_id = g.away_team_id
		WHERE g.game_date = ${date}
		ORDER BY g.game_pk`

	return Response.json(rows)

}

async function latestGameDate() {

	const [row] = await sql`SELECT DATE_FORMAT(MAX(game_date), '%Y-%m-%d') AS date FROM game`

	return Response.json(row)

}

async function game(request: Request) {

	const id = Number(request.params.id)

	const [info] = await sql`
		SELECT g.game_pk, DATE_FORMAT(g.game_date, '%Y-%m-%d') AS game_date, g.game_type, g.home_score, g.away_score,
			h.team_id AS home_id, h.abbreviation AS home, h.name AS home_name,
			a.team_id AS away_id, a.abbreviation AS away, a.name AS away_name,
			(SELECT COUNT(*) FROM game s
				WHERE s.game_type = g.game_type AND YEAR(s.game_date) = YEAR(g.game_date) AND s.game_date <= g.game_date
				AND LEAST(s.home_team_id, s.away_team_id) = LEAST(g.home_team_id, g.away_team_id)
				AND GREATEST(s.home_team_id, s.away_team_id) = GREATEST(g.home_team_id, g.away_team_id)) AS series_game
		FROM game_result g
		JOIN team h ON h.team_id = g.home_team_id
		JOIN team a ON a.team_id = g.away_team_id
		WHERE g.game_pk = ${id}`

	if (!info) {

		return Response.json({ error: 'Game not found' }, { status: 404 })

	}

	const innings = await sql`SELECT team_id, inning, runs FROM line_score WHERE game_pk = ${id} ORDER BY inning`
	const totals = await sql`SELECT team_id, runs, hits, errors FROM team_game WHERE game_pk = ${id}`

	const batting = await sql`
		SELECT b.team_id, b.player_id, b.batting_sequence, p.first_name, p.last_name, b.ab, b.r, b.h, b.rbi, b.bb, b.so
		FROM batting_game b JOIN player p USING (player_id)
		WHERE b.game_pk = ${id} AND b.batting_order IS NOT NULL
		ORDER BY b.batting_order, b.batting_sequence`

	const decisions = await sql`
		SELECT d.player_id, p.last_name, d.win
		FROM pitching_game d JOIN player p USING (player_id)
		WHERE d.game_pk = ${id} AND (d.win = 1 OR d.loss = 1)`

	return Response.json({ ...info, innings, totals, batting, decisions })

}

async function comparisons() {

	return Response.json(await sql`SELECT comparison_id, name FROM comparison ORDER BY created_at, comparison_id`)

}

async function comparison(request: Request) {

	const id = Number(request.params.id)

	const players = await sql`
		SELECT p.player_id, p.first_name, p.last_name
		FROM comparison_player c JOIN player p USING (player_id)
		WHERE c.comparison_id = ${id}
		ORDER BY p.last_name`

	const seasons = await sql`
		SELECT l.player_id, l.season, l.bvm, l.ops, l.annual_payroll
		FROM bvm_leaderboard l JOIN comparison_player c USING (player_id)
		WHERE c.comparison_id = ${id}`

	return Response.json({ players, seasons })

}

async function createComparison(request: Request) {

	const { name } = await request.json() as { name: string }

	const result = await sql`INSERT INTO comparison (name) VALUES (${name.trim()})`

	return Response.json({ comparison_id: result.lastInsertRowid }, { status: 201 })

}

async function renameComparison(request: Request) {

	const { name } = await request.json() as { name: string }

	await sql`UPDATE comparison SET name = ${name.trim()} WHERE comparison_id = ${Number(request.params.id)}`

	return new Response(null, { status: 204 })

}

async function deleteComparison(request: Request) {

	await sql`DELETE FROM comparison WHERE comparison_id = ${Number(request.params.id)}`

	return new Response(null, { status: 204 })

}

async function addComparisonPlayer(request: Request) {

	const { playerId } = await request.json() as { playerId: number }

	await sql`INSERT INTO comparison_player (comparison_id, player_id) VALUES (${Number(request.params.id)}, ${playerId})`

	return new Response(null, { status: 204 })

}

async function removeComparisonPlayer(request: Request) {

	await sql`DELETE FROM comparison_player WHERE comparison_id = ${Number(request.params.id)} AND player_id = ${Number(request.params.playerId)}`

	return new Response(null, { status: 204 })

}

async function metrics() {

	const rows = await sql`SELECT metric_id, name, version, description FROM metric ORDER BY name, version DESC`
	const components = await sql`SELECT metric_id, component, weight FROM metric_component ORDER BY component`

	return Response.json(rows.map((metric: { metric_id: number }) => ({

		...metric,
		components: components.filter((row: { metric_id: number }) => row.metric_id === metric.metric_id)

	})))

}

// Versions are immutable (business rule 7): every save inserts the next version.
async function createMetric(request: Request) {

	const { name, description, components } = await request.json() as { name: string, description: string, components: Component[] }

	const metricId = await sql.begin(async (transaction) => {

		const [{ next }] = await transaction`SELECT COALESCE(MAX(version), 0) + 1 AS next FROM metric WHERE name = ${name.trim()}`
		const result = await transaction`INSERT INTO metric (name, version, description) VALUES (${name.trim()}, ${next}, ${description.trim()})`

		for (const row of components) {

			await transaction`INSERT INTO metric_component (metric_id, component, weight) VALUES (${result.lastInsertRowid}, ${row.component.trim()}, ${row.weight})`

		}

		return result.lastInsertRowid

	})

	return Response.json({ metric_id: metricId }, { status: 201 })

}

async function deleteMetric(request: Request) {

	const id = Number(request.params.id)

	await sql.begin(async (transaction) => {

		await transaction`DELETE FROM metric_component WHERE metric_id = ${id}`
		await transaction`DELETE FROM metric WHERE metric_id = ${id}`

	})

	return new Response(null, { status: 204 })

}

async function audit(request: Request) {

	const table = optional(new URL(request.url).searchParams.get('table'))

	const rows = await sql`
		SELECT audit_id, table_name, action, row_key, old_value, new_value, changed_at
		FROM audit_log
		WHERE ${table} IS NULL OR table_name = ${table}
		ORDER BY audit_id DESC
		LIMIT 200`

	return Response.json(rows)

}

Bun.serve({

	port,

	routes: {

		'/api/filters': { GET: filters },
		'/api/leaderboard': { GET: leaderboard },

		'/api/players': { GET: searchPlayers },
		'/api/players/:id': { GET: player },

		'/api/teams': { GET: teams },
		'/api/teams/:id': { GET: team },

		'/api/games': { GET: games },
		'/api/games/latest': { GET: latestGameDate },
		'/api/games/:id': { GET: game },

		'/api/comparisons': { GET: comparisons, POST: createComparison },
		'/api/comparisons/:id': { GET: comparison, PATCH: renameComparison, DELETE: deleteComparison },
		'/api/comparisons/:id/players': { POST: addComparisonPlayer },
		'/api/comparisons/:id/players/:playerId': { DELETE: removeComparisonPlayer },

		'/api/metrics': { GET: metrics, POST: createMetric },
		'/api/metrics/:id': { DELETE: deleteMetric },

		'/api/audit': { GET: audit }

	},

	error(error) {

		return Response.json({ error: error.message }, { status: 400 })

	}

})

console.log(`API on http://localhost:${port}`)
