"use client";

import { useWallet } from "./lib/wallet/context";
import { GridBackground } from "./components/grid-background";
import { ThemeToggle } from "./components/theme-toggle";
import { ClusterSelect } from "./components/cluster-select";
import { WalletButton } from "./components/wallet-button";
import { CreatePollCard } from "./components/voting/CreatePollCard";
import { VoteCard } from "./components/voting/VoteCard";
import { PollList } from "./components/voting/PollList";
import { AddCandidateCard } from "./components/voting/AddCandidateCard";

export default function Home() {
  const { wallet, status } = useWallet();
  const address = wallet?.account.address;

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <GridBackground />

      <div className="relative z-10">
        {/* Header */}
        <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="text-sm font-semibold tracking-tight">
            Solana Voting DApp
          </span>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <ClusterSelect />
            <WalletButton />
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-6">
          {/* Hero */}
          <section className="py-12 md:py-20">
            <div className="flex flex-col gap-8">
              <div>
                <h1 className="font-black tracking-tight">
                  <span className="block text-5xl md:text-7xl">
                    🗳️ Solana Voting DApp
                  </span>
                  <span className="mt-3 block text-3xl md:text-5xl text-foreground/80">
                    Create Polls. Cast Votes. View Results.
                  </span>
                </h1>
              </div>

              <p className="max-w-3xl text-lg leading-relaxed text-foreground/60">
                A decentralized voting application built with Anchor and Solana.
                Create secure on-chain polls, vote directly from your wallet, and
                view election results in real time.
              </p>

              {status === "connected" && address && (
                <div className="inline-flex w-fit rounded-xl border border-border-low bg-card px-4 py-2 text-sm">
                  <span className="font-medium">
                    Wallet Connected
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* Voting Section */}
          <div className="space-y-8 pb-20">
            <CreatePollCard />
            <AddCandidateCard />
            <PollList />
            <VoteCard />
          </div>
        </main>
      </div>
    </div>
  );
}