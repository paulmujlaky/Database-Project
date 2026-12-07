import { useState } from 'react'
import { useApi, type PlayerResult } from '../api'
import { fullName } from '../format'

interface Props {

	placeholder: string
	onPick: (player: PlayerResult) => void

	className?: string

}

export function PlayerSearch({ placeholder, onPick, className = '' }: Props) {

	const [query, setQuery] = useState('')

	const trimmed = query.trim()
	const [results] = useApi<PlayerResult[]>(trimmed.length >= 2 ? `/players?q=${encodeURIComponent(trimmed)}` : null)

	const pick = (player: PlayerResult) => {

		setQuery('')
		onPick(player)

	}

	return (

		<div className={`relative ${className}`}>

			<input type="search" aria-label={placeholder} placeholder={placeholder} value={query} onChange={(event) => setQuery(event.target.value)} className="seg w-full cursor-text" />

			{trimmed.length >= 2 && results && (

				<ul className="absolute z-10 mt-px max-h-80 w-full overflow-y-auto border border-line bg-white shadow-sm">

					{results.length === 0 && (<li className="px-4 py-3 text-muted">No players found</li>)}

					{results.map((player) => (

						<li key={player.player_id}>

							<button type="button" onClick={() => pick(player)} className="flex w-full items-baseline justify-between gap-4 px-4 py-2.5 text-left hover:bg-ground">

								<span className="font-semibold">{fullName(player)}</span>
								<span className="font-mono text-sm text-muted">{player.team ?? ''} {player.primary_position}</span>

							</button>

						</li>

					))}

				</ul>

			)}

		</div>

	)

}
