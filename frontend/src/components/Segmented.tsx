interface Option {

	value: string
	label: string

}

interface Props {

	label: string
	options: Option[]

	value: string
	onChange: (value: string) => void

}

export function Segmented({ label, options, value, onChange }: Props) {

	return (

		<div role="group" aria-label={label} className="flex flex-wrap">

			{options.map((option, index) => (<button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)} className={`seg ${index > 0 ? 'border-l-0' : ''} ${option.value === value ? 'seg-on' : ''}`}>{option.label}</button>))}

		</div>

	)

}
