import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { request, useApi, type AuditEntry, type Metric } from '../api'

import { Header } from '../components/Layout'
import { Select } from '../components/Select'

interface Draft {

	name: string
	description: string
	components: { component: string, weight: string }[]

}

const empty: Draft = { name: '', description: '', components: [] }

const tables = ['metric', 'metric_component', 'comparison', 'comparison_player']

const tags = {

	INSERT: 'bg-[#E3EEE8] text-field',
	UPDATE: 'bg-[#ECEFED] text-ink',
	DELETE: 'bg-[#F8E6DA] text-[#8E3E12]'

}

function toDraft(metric: Metric): Draft {

	return {

		name: metric.name,
		description: metric.description,
		components: metric.components.map((row) => ({ component: row.component, weight: Number(row.weight).toFixed(4) }))

	}

}

function AuditLog({ version }: { version: number }) {

	const [table, setTable] = useState('')
	const [entries, reload] = useApi<AuditEntry[]>(`/audit?table=${table}`)

	useEffect(() => {

		reload()

	}, [version])

	return (

		<section id="audit" className="col-span-7 flex flex-col gap-4">

			<div className="flex items-end justify-between">

				<h2 className="font-display text-[40px] font-bold">Audit log</h2>

				<Select label="Table" value={table} onChange={setTable} options={[{ value: '', label: 'All tables' }, ...tables.map((name) => ({ value: name, label: name }))]} className="min-w-44" />

			</div>

			<div className="panel">

				<table className="w-full border-collapse text-left text-sm">

					<thead>

						<tr>

							<th scope="col" className="th text-left">Time</th>
							<th scope="col" className="th text-left">Action</th>
							<th scope="col" className="th text-left">Row</th>
							<th scope="col" className="th text-left">Change</th>

						</tr>

					</thead>

					<tbody>

						{entries?.map((entry) => (

							<tr key={entry.audit_id} className="border-b border-rule">

								<td className="px-3 py-2.5 font-mono whitespace-nowrap text-muted">{new Date(entry.changed_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</td>
								<td className="px-3 py-2.5"><span className={`inline-block px-2 py-0.5 font-mono text-xs font-semibold ${tags[entry.action]}`}>{entry.action}</span></td>
								<td className="px-3 py-2.5">{entry.table_name} <span className="font-mono text-muted">{entry.row_key}</span></td>
								<td className="px-3 py-2.5 font-mono">{entry.old_value ?? ''} → {entry.new_value ?? ''}</td>

							</tr>

						))}

					</tbody>

				</table>

			</div>

		</section>

	)

}

export function Admin() {

	const [metrics, reloadMetrics] = useApi<Metric[]>('/metrics')

	const [selectedId, setSelectedId] = useState<number | null>(null)
	const [draft, setDraft] = useState<Draft>(empty)
	const [error, setError] = useState('')
	const [changes, setChanges] = useState(0)

	useEffect(() => {

		if (metrics && selectedId === null && metrics[0]) {

			setSelectedId(metrics[0].metric_id)
			setDraft(toDraft(metrics[0]))

		}

	}, [metrics])

	const nextVersion = 1 + Math.max(0, ...(metrics ?? []).filter((metric) => metric.name === draft.name.trim()).map((metric) => metric.version))

	const select = (id: number) => {

		const metric = metrics?.find((item) => item.metric_id === id)

		setSelectedId(id)
		setDraft(metric ? toDraft(metric) : empty)
		setError('')

	}

	const startNew = () => {

		setSelectedId(0)
		setDraft(empty)
		setError('')

	}

	const updateComponent = (index: number, field: 'component' | 'weight', value: string) => {

		setDraft({ ...draft, components: draft.components.map((row, position) => position === index ? { ...row, [field]: value } : row) })

	}

	const run = async (action: () => Promise<number | null>) => {

		try {

			const id = await action()

			setError('')
			setChanges(changes + 1)
			reloadMetrics()
			setSelectedId(id)

		} catch (problem) {

			setError((problem as Error).message)

		}

	}

	const save = (event: FormEvent) => {

		event.preventDefault()

		run(async () => {

			const body = { ...draft, components: draft.components.map((row) => ({ component: row.component, weight: Number(row.weight) })) }
			const { metric_id } = await request<{ metric_id: number }>('/metrics', 'POST', body)

			return metric_id

		})

	}

	const remove = () => {

		const metric = metrics?.find((item) => item.metric_id === selectedId)

		if (!metric || !confirm(`Delete ${metric.name} v${metric.version}?`)) {

			return

		}

		run(async () => {

			await request(`/metrics/${metric.metric_id}`, 'DELETE')
			setDraft(empty)

			return null

		})

	}

	return (

		<div className="min-h-screen">

			<Header suffix="Admin">

				<a href="#metrics" className="py-5 text-nav hover:text-white">Metrics</a>
				<a href="#audit" className="py-5 text-nav hover:text-white">Audit log</a>
				<Link to="/" className="py-5 text-nav hover:text-white">Back to site</Link>

			</Header>

			<main className="mx-auto grid max-w-[1240px] grid-cols-12 items-start gap-6 px-8 pt-10 pb-16">

				<section id="metrics" className="col-span-5 flex flex-col gap-4">

					<div className="flex items-end justify-between">

						<h1 className="font-display text-[40px] font-bold">Metrics</h1>

						<button type="button" onClick={startNew} className="seg min-h-11 font-semibold text-accent">+ New</button>

					</div>

					<Select label="Metric" variant="field" value={String(selectedId ?? '')} onChange={(value) => select(Number(value))} className="font-mono font-semibold" options={[...(selectedId === 0 ? [{ value: '0', label: 'New metric' }] : []), ...(metrics ?? []).map((metric) => ({ value: String(metric.metric_id), label: `${metric.name} v${metric.version}` }))]} />

					<form onSubmit={save} className="flex flex-col gap-4 border border-line bg-white p-[22px]">

						<label className="flex flex-col gap-1.5">

							<span className="label">Name</span>
							<input required maxLength={50} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="field" />

						</label>

						<label className="flex flex-col gap-1.5">

							<span className="label">Description</span>
							<textarea required maxLength={500} rows={3} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} className="field resize-y" />

						</label>

						<fieldset className="flex flex-col gap-2">

							<legend className="label mb-2">Components, weight −1 to 1</legend>

							{draft.components.map((row, index) => (

								<div key={index} className="flex items-center gap-2">

									<input required aria-label="Component" maxLength={50} value={row.component} onChange={(event) => updateComponent(index, 'component', event.target.value)} className="field flex-1 font-mono text-sm" />
									<input required aria-label="Weight" type="number" min={-1} max={1} step={0.0001} value={row.weight} onChange={(event) => updateComponent(index, 'weight', event.target.value)} className="field w-28 text-right font-mono" />
									<button type="button" aria-label="Remove component" onClick={() => setDraft({ ...draft, components: draft.components.filter((_, position) => position !== index) })} className="seg flex items-center justify-center px-3.5"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 10 10"><path d="M1 1l8 8M9 1l-8 8" stroke="currentColor" strokeWidth="1.6" /></svg></button>

								</div>

							))}

							<button type="button" onClick={() => setDraft({ ...draft, components: [...draft.components, { component: '', weight: '0' }] })} className="seg min-h-11 self-start text-accent">+ Component</button>

						</fieldset>

						{error && (<p className="text-sm text-accent">{error}</p>)}

						<div className="flex flex-wrap justify-between gap-2 border-t border-rule pt-4">

							<button type="button" disabled={!selectedId} onClick={remove} className="seg min-h-11 text-accent">Delete</button>
							<button type="submit" className="seg seg-on min-h-11">Save as v{nextVersion}</button>

						</div>

					</form>

				</section>

				<AuditLog version={changes} />

			</main>

		</div>

	)

}
