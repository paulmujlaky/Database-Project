import { useEffect, useRef, useState } from 'react'

interface Props {

	positions: string[]

	value: string
	onChange: (value: string) => void

}

const spots: Record<string, [number, number]> = {

	C: [120, 214],
	'1B': [172, 142],
	'2B': [150, 112],
	SS: [90, 112],
	'3B': [68, 142],
	LF: [48, 72],
	CF: [120, 40],
	RF: [192, 72]

}

const outfield = ['LF', 'CF', 'RF']

const names: Record<string, string> = {

	C: 'Catcher',
	'1B': 'First base',
	'2B': 'Second base',
	SS: 'Shortstop',
	'3B': 'Third base',
	LF: 'Left field',
	CF: 'Center field',
	RF: 'Right field',
	OF: 'Outfield',
	DH: 'Designated hitter',
	TWP: 'Two-way player'

}

function Field({ value, choose, compact = false }: { value: string, choose?: (position: string) => void, compact?: boolean }) {

	const lit = (position: string) => position === value || (value === 'OF' && outfield.includes(position))

	return (

		<svg viewBox="0 0 240 236" className={compact ? 'h-[18px] w-[18px]' : 'w-full'} aria-hidden={compact || undefined}>

			{compact ? (

				<>

					<path d="M120 204 L10 94 A155.6 155.6 0 0 1 230 94 Z" fill="var(--color-field)" />
					<path d="M120 212 L180 150 Q120 64 60 150 Z" fill="#B98A5A" />
					<path d="M120 192 L160 152 L120 112 L80 152 Z" fill="#2C5747" />
					<path d="M120 204 L10 94 M120 204 L230 94" stroke="white" strokeOpacity=".6" strokeWidth="6" />

				</>

			) : (

				<>

					<path d="M120 204 L10 94 A155.6 155.6 0 0 1 230 94 Z" fill="var(--color-ground)" stroke="var(--color-line)" strokeWidth="1.5" />
					<path d="M120 204 L162 162 L120 120 L78 162 Z" fill="white" stroke="var(--color-line)" strokeWidth="1.5" />

				</>

			)}

			{compact && Object.entries(spots).filter(([position]) => lit(position)).map(([position, [x, y]]) => (<circle key={position} cx={x} cy={y} r="22" fill="var(--color-amber)" />))}

			{!compact && Object.entries(spots).filter(([position]) => choose && names[position]).map(([position, [x, y]]) => (

				<g key={position} role="button" tabIndex={0} aria-label={names[position]} aria-pressed={position === value} onClick={() => choose?.(position)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose?.(position) } }} className="group cursor-pointer outline-none">

					<circle cx={x} cy={y} r="16" fill={lit(position) ? 'var(--color-field)' : 'white'} stroke={lit(position) ? 'var(--color-field)' : 'var(--color-line)'} strokeWidth="1.5" className="transition-colors group-hover:stroke-[var(--color-ink)] group-focus-visible:stroke-[var(--color-ink)] group-focus-visible:stroke-[2.5]" />
					<text x={x} y={y} dy=".35em" textAnchor="middle" fontSize="12" fontWeight="600" fontFamily="var(--font-mono)" fill={lit(position) ? 'white' : 'var(--color-ink)'} className="pointer-events-none select-none">{position}</text>

				</g>

			))}

		</svg>

	)

}

export function PositionPicker({ positions, value, onChange }: Props) {

	const [open, setOpen] = useState(false)
	const root = useRef<HTMLDivElement>(null)
	const trigger = useRef<HTMLButtonElement>(null)

	useEffect(() => {

		if (!open) {

			return

		}

		const close = (event: MouseEvent) => {

			if (!root.current?.contains(event.target as Node)) {

				setOpen(false)

			}

		}

		document.addEventListener('mousedown', close)

		return () => document.removeEventListener('mousedown', close)

	}, [open])

	const choose = (position: string) => {

		onChange(position === value ? '' : position)
		setOpen(false)
		trigger.current?.focus()

	}

	const extras = positions.filter((position) => !spots[position])
	const label = value ? `${value} · ${names[value] ?? value}` : 'All positions'

	return (

		<div ref={root} className="relative" onKeyDown={(event) => { if (event.key === 'Escape') { setOpen(false); trigger.current?.focus() } }}>

			<button ref={trigger} type="button" aria-label="Position" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)} className="seg select-trigger flex min-w-48 items-center justify-between gap-3 text-left">

				<span className="flex items-center gap-2.5">

					<Field value={value} compact />
					<span className="truncate">{label}</span>

				</span>

				<svg aria-hidden="true" width="12" height="8" viewBox="0 0 12 8" className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>

			</button>

			{open && (

				<div role="dialog" aria-label="Choose a position" className="absolute right-0 z-20 mt-px flex w-72 flex-col gap-3 border border-line bg-white p-3 shadow-md">

					<Field value={value} choose={choose} />

					<div className="flex flex-wrap gap-1.5">

						<button type="button" aria-pressed={value === ''} onClick={() => choose('')} className={`seg min-h-9 px-3 text-sm ${value === '' ? 'seg-on' : ''}`}>All</button>
						{extras.map((position) => (<button key={position} type="button" title={names[position]} aria-pressed={value === position} onClick={() => choose(position)} className={`seg min-h-9 px-3 font-mono text-sm ${value === position ? 'seg-on' : ''}`}>{position}</button>))}

					</div>

				</div>

			)}

		</div>

	)

}
