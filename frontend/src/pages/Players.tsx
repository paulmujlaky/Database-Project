import { useNavigate } from 'react-router-dom'
import { PlayerSearch } from '../components/PlayerSearch'

export function Players() {

	const navigate = useNavigate()

	return (

		<>

			<h1 className="font-display text-[64px] leading-[.95] font-bold">Players</h1>

			<PlayerSearch placeholder="Search by name" onPick={(player) => navigate(`/players/${player.player_id}`)} className="max-w-xl" />

		</>

	)

}
