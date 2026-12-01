import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="py-24 text-center">
      <p className="text-8xl font-black italic text-f1-red">404</p>
      <h1 className="mt-4 text-2xl font-bold uppercase">Off track!</h1>
      <p className="mt-2 text-zinc-400">This page doesn't exist.</p>
      <Link to="/" className="mt-6 inline-block rounded-lg bg-f1-red px-5 py-2.5 font-bold uppercase tracking-wider text-white transition hover:bg-f1-red-light">
        Back to home
      </Link>
    </div>
  )
}
