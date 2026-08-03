"use client";

import { useEffect, useState } from "react";
import { createSolanaClient } from "../../lib/solana-client";
import { useCluster } from "../cluster-context";

import {
  fetchMaybePollRegistry,
  findPollRegistryPda,
  fetchAllMaybePollAccount,
  findPollAccountPda,
} from "../../generated/voting";

type PollListItem = {
  address: string;
  pollId: bigint;
  pollName: string;
  pollDescription: string;
  pollVotingStart: bigint;
  pollVotingEnd: bigint;
  pollClosed: boolean;
};

export function PollList() {
  const { cluster } = useCluster();

  const [polls, setPolls] = useState<PollListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPolls() {
      setLoading(true);
      try {
        const client = createSolanaClient(cluster);

        const [registryAddress] = await findPollRegistryPda();
        const maybeRegistry = await fetchMaybePollRegistry(
          client.rpc,
          registryAddress
        );

        if (!maybeRegistry.exists || maybeRegistry.data.count === 0n) {
          setPolls([]);
          return;
        }

        const count = maybeRegistry.data.count;

        // Derive every poll PDA from 0..count and batch-fetch them.
        const pollAddresses = await Promise.all(
          Array.from({ length: Number(count) }, (_, i) =>
            findPollAccountPda({ pollId: BigInt(i) }).then(([addr]) => addr)
          )
        );

        const accounts = await fetchAllMaybePollAccount(
          client.rpc,
          pollAddresses
        );

        const loaded: PollListItem[] = accounts
          .map((acc, i) =>
            acc.exists
              ? {
                  address: acc.address,
                  pollId: BigInt(i),
                  pollName: acc.data.pollName,
                  pollDescription: acc.data.pollDescription,
                  pollVotingStart: acc.data.pollVotingStart,
                  pollVotingEnd: acc.data.pollVotingEnd,
                  pollClosed: acc.data.pollClosed,
                }
              : null
          )
          .filter((p): p is PollListItem => p !== null);

        setPolls(loaded);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadPolls();
  }, [cluster]);

  return (
    <div className="rounded-2xl border border-border-low bg-card p-6">
      <h2 className="mb-6 text-2xl font-bold">Polls</h2>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading polls...</p>
      ) : polls.length === 0 ? (
        <p className="text-sm text-muted-foreground">No polls found.</p>
      ) : (
        <div className="space-y-3">
          {polls.map((poll) => {
            const now = Date.now() / 1000;
            const started = now >= Number(poll.pollVotingStart);
            const ended = now > Number(poll.pollVotingEnd);
            const status = poll.pollClosed
              ? "Closed"
              : !started
              ? "Not started"
              : ended
              ? "Ended"
              : "Active";

            return (
              <div
                key={poll.address}
                className="rounded-lg border border-border-low p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{poll.pollName}</span>
                  <span className="text-xs text-muted-foreground">
                    #{poll.pollId.toString()} · {status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {poll.pollDescription}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
