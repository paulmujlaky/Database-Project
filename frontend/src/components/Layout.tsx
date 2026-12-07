import type { ReactNode } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'

const links = [

	{ to: '/', label: 'Leaders' },
	{ to: '/players', label: 'Players' },
	{ to: '/teams', label: 'Teams' },
	{ to: '/games', label: 'Games' },
	{ to: '/compare', label: 'Compare' },
	{ to: '/about', label: 'About' }

]

export function Wordmark({ suffix }: { suffix?: string }) {

	return (

		<Link to="/" className="flex items-center gap-0.5 font-display text-[22px] font-bold text-field hover:text-field">

			<span className="bg-white px-1.5 py-0.5">B</span>
			<span className="bg-white px-1.5 py-0.5">V</span>
			<span className="bg-amber px-1.5 py-0.5">M</span>

			{suffix && (<span className="pl-2.5 text-amber-light">{suffix}</span>)}

		</Link>

	)

}

export function navClass({ isActive }: { isActive: boolean }) {

	return `py-5 ${isActive ? 'text-white shadow-[inset_0_-3px_0_var(--color-amber)]' : 'text-nav hover:text-white'}`

}

export function Header({ children, suffix }: { children: ReactNode, suffix?: string }) {

	return (

		<header className="bg-field">

			<div className="mx-auto flex min-h-16 max-w-[1240px] flex-wrap items-center justify-between gap-4 px-8">

				<Wordmark suffix={suffix} />

				<nav className="flex flex-wrap gap-7 font-display text-base font-semibold tracking-[.4px]">{children}</nav>

			</div>

		</header>

	)

}

export function Layout() {

	return (

		<div className="min-h-screen">

			<Header>

				{links.map((link) => (<NavLink key={link.to} to={link.to} end={link.to === '/'} className={navClass}>{link.label}</NavLink>))}

			</Header>

			<main className="mx-auto flex max-w-[1240px] flex-col gap-6 px-8 pt-10 pb-16">

				<Outlet />

			</main>

		</div>

	)

}
