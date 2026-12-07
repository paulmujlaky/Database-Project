import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'

export interface SelectOption {

	value: string
	label: string

}

interface Props {

	label: string
	options: SelectOption[]

	value: string
	onChange: (value: string) => void

	variant?: 'seg' | 'field'
	className?: string

}

export function Select({ label, options, value, onChange, variant = 'seg', className = '' }: Props) {

	const [open, setOpen] = useState(false)
	const [active, setActive] = useState(0)

	const root = useRef<HTMLDivElement>(null)
	const list = useRef<HTMLUListElement>(null)
	const id = useId()

	const selectedIndex = options.findIndex((option) => option.value === value)
	const current = options[selectedIndex]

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

	useEffect(() => {

		if (open) {

			list.current?.children[active]?.scrollIntoView({ block: 'nearest' })

		}

	}, [open, active])

	const show = () => {

		setActive(Math.max(selectedIndex, 0))
		setOpen(true)

	}

	const pick = (index: number) => {

		const option = options[index]

		if (option) {

			onChange(option.value)

		}

		setOpen(false)

	}

	const keyDown = (event: KeyboardEvent) => {

		const last = options.length - 1

		const moves: Record<string, () => void> = {

			ArrowDown: () => open ? setActive(Math.min(active + 1, last)) : show(),
			ArrowUp: () => open ? setActive(Math.max(active - 1, 0)) : show(),
			Home: () => setActive(0),
			End: () => setActive(last),
			Enter: () => open ? pick(active) : show(),
			' ': () => open ? pick(active) : show(),
			Escape: () => setOpen(false),
			Tab: () => setOpen(false)

		}

		const move = moves[event.key]

		if (move) {

			if (event.key !== 'Tab') {

				event.preventDefault()

			}

			move()

		}

	}

	return (

		<div ref={root} className={`relative ${variant === 'field' ? 'w-full' : ''} ${className}`}>

			<button type="button" role="combobox" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={id} aria-activedescendant={open ? `${id}-${active}` : undefined} onClick={() => open ? setOpen(false) : show()} onKeyDown={keyDown} className={`${variant} select-trigger flex w-full items-center justify-between gap-3 text-left`}>

				<span className="truncate">{current?.label ?? ''}</span>

				<svg aria-hidden="true" width="12" height="8" viewBox="0 0 12 8" className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>

			</button>

			{open && (

				<ul ref={list} id={id} role="listbox" aria-label={label} className="absolute z-20 mt-px max-h-72 min-w-full overflow-y-auto border border-line bg-white shadow-md">

					{options.map((option, index) => (

						<li key={option.value} id={`${id}-${index}`} role="option" aria-selected={option.value === value} onMouseEnter={() => setActive(index)} onMouseDown={(event) => event.preventDefault()} onClick={() => pick(index)} className={`cursor-pointer px-4 py-2.5 whitespace-nowrap ${index === active ? 'bg-ground' : ''} ${option.value === value ? 'font-semibold text-accent' : ''}`}>{option.label}</li>

					))}

				</ul>

			)}

		</div>

	)

}
