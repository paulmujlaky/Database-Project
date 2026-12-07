export interface Tile {

	label: string
	value: string

}

export function Tiles({ tiles, size = 'text-[34px]' }: { tiles: Tile[], size?: string }) {

	return (

		<dl className="grid border border-field bg-white" style={{ gridTemplateColumns: `repeat(${tiles.length}, minmax(0, 1fr))` }}>

			{tiles.map((tile, index) => {

				const last = index === tiles.length - 1

				return (

					<div key={tile.label} className={`flex flex-col text-center ${last ? 'bg-cream' : 'border-r border-field'}`}>

						<dt className={`px-5 py-1.5 font-display text-[13px] font-semibold tracking-[.5px] ${last ? 'bg-field-dark text-amber-light' : 'bg-field text-head'}`}>{tile.label}</dt>
						<dd className={`px-5 py-3.5 font-mono ${size} ${last ? 'font-semibold text-accent' : 'font-medium'}`}>{tile.value}</dd>

					</div>

				)

			})}

		</dl>

	)

}
