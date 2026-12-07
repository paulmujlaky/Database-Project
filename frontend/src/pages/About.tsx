import { Link } from 'react-router-dom'
import { useApi, type Metric } from '../api'

const steps = [

	{ title: 'Runs created', text: 'Season totals from box scores.' },
	{ title: 'League baseline', text: 'What an average hitter makes of the same chances.' },
	{ title: 'Per million', text: 'Divided by adjusted payroll. Compare within a pay class.' }

]

const sources = [

	{ name: 'Retrosheet', use: 'Box scores: hits, walks, total bases' },
	{ name: 'MLB Stats API', use: 'Games, teams, rosters' },
	{ name: 'Baseball Savant', use: 'Pitch-level Statcast data' },
	{ name: 'Spotrac', use: 'Adjusted payroll and service time' },
	{ name: 'FanGraphs', use: 'WAR, shown for context' }

]

export function About() {

	const [metrics] = useApi<Metric[]>('/metrics')

	const version = metrics?.find((metric) => metric.name === 'BVM')?.version

	return (

		<>

			<div className="flex flex-wrap items-end justify-between gap-3">

				<h1 className="font-display text-[64px] leading-[.95] font-bold">Batting Value per Million</h1>

				{version && (<span className="border border-line bg-white px-3 py-2 font-mono text-[15px] font-semibold">v{version}</span>)}

			</div>

			<div className="flex flex-col gap-3.5 bg-field p-8 font-mono text-white">

				<p className="text-[28px]"><span className="text-amber-light">BVM</span> = 1,000,000 × (RC − xRC) ÷ payroll</p>
				<p className="text-lg text-nav">RC = (H + BB) × TB ÷ (AB + BB)</p>
				<p className="text-lg text-nav">xRC = (AB + BB) × league RC per chance</p>

			</div>

			<ol className="grid grid-cols-3 gap-4">

				{steps.map((step, index) => (

					<li key={step.title} className="flex flex-col gap-2 border border-line bg-white p-[22px]">

						<span className="font-mono text-[15px] font-semibold text-accent">0{index + 1}</span>
						<h2 className="font-display text-2xl font-bold">{step.title}</h2>
						<p className="text-muted">{step.text}</p>

					</li>

				))}

			</ol>

			<p className="text-muted">Hitters need 100 at-bats in the season to qualify.</p>

			<h2 className="mt-4 font-display text-[32px] font-bold">Sources</h2>

			<table className="w-full border-collapse border border-line bg-white">

				<tbody>

					{sources.map((source) => (

						<tr key={source.name}>

							<th scope="row" className="w-[30%] border-b border-rule px-4 py-3.5 text-left text-[17px] font-semibold">{source.name}</th>
							<td className="border-b border-rule px-4 py-3.5 text-muted">{source.use}</td>

						</tr>

					))}

				</tbody>

			</table>

			<div className="flex justify-end text-sm">

				<Link to="/admin" className="text-muted">Admin</Link>

			</div>

		</>

	)

}
