import Link from "next/link";

export function Navbar() {
  return (
    <nav className="flex items-center justify-between p-6 border-b">
      <Link href="/" className="font-bold text-xl">
        🗳️ Voting
      </Link>

      <div className="flex gap-6">
        <Link href="/">Home</Link>
        <Link href="/create">Create Poll</Link>
      </div>
    </nav>
  );
}