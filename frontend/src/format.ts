type Numeric = number | string | null

const dash = '–'

export function money(value: Numeric) {

	if (value === null) {

		return dash

	}

	const millions = Number(value) / 1e6

	return `$${millions.toFixed(millions >= 100 ? 0 : 1)}M`

}

export function fixed(value: Numeric, digits = 2) {

	return value === null ? dash : Number(value).toFixed(digits).replace('-', '−')

}

export function ops(value: Numeric) {

	return value === null ? dash : Number(value).toFixed(3).replace(/^0/, '')

}

export function signed(value: Numeric) {

	if (value === null) {

		return dash

	}

	const number = Number(value)

	return `${number < 0 ? '−' : '+'}${Math.abs(number).toFixed(1)}`

}

export function payClass(value: string | null) {

	const labels: Record<string, string> = { 'pre-arb': 'Pre-arb', arbitration: 'Arbitration', veteran: 'Veteran' }

	return value ? labels[value] : dash

}

export function fullName(player: { first_name: string, last_name: string }) {

	return `${player.first_name} ${player.last_name}`

}
