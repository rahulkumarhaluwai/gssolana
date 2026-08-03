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

  const PAGE_SIZE = 10;

const [polls, setPolls] = useState<PollListItem[]>([]);
const [loading, setLoading] = useState(true);
const [loadingMore, setLoadingMore] = useState(false);
const [totalCount, setTotalCount] = useState(0);
const [oldestLoadedId, setOldestLoadedId] = useState<bigint | null>(null);

async function fetchPollRange(
  client: ReturnType<typeof createSolanaClient>,
  fromId: bigint,
  toId: bigint
) {
  const ids: bigint[] = [];
  for (let i = fromId; i >= toId; i--) ids.push(i);

  const addresses = await Promise.all(
    ids.map((id) => findPollAccountPda({ pollId: id }).then(([a]) => a))
  );
  const accounts = await fetchAllMaybePollAccount(client.rpc, addresses);

  const result: PollListItem[] = [];
  accounts.forEach((acc, i) => {
    if (!acc.exists) return;
    try {
      result.push({
        address: acc.address,
        pollId: ids[i],
        pollName: acc.data.pollName,
        pollDescription: acc.data.pollDescription,
        pollVotingStart: acc.data.pollVotingStart,
        pollVotingEnd: acc.data.pollVotingEnd,
        pollClosed: acc.data.pollClosed,
      });
    } catch {
    }
  });
  return result;
}

  useEffect(() => {
  async function loadPolls() {
    setLoading(true);
    try {
      const client = createSolanaClient(cluster);
      const [registryAddress] = await findPollRegistryPda();
      const maybeRegistry = await fetchMaybePollRegistry(client.rpc, registryAddress);

      if (!maybeRegistry.exists || maybeRegistry.data.count === 0n) {
        setPolls([]);
        setTotalCount(0);
        return;
      }

      const count = maybeRegistry.data.count;
      setTotalCount(Number(count));

      const newestId = count - 1n;
      const oldestInPage = newestId - BigInt(PAGE_SIZE - 1) < 0n ? 0n : newestId - BigInt(PAGE_SIZE - 1);

      const firstPage = await fetchPollRange(client, newestId, oldestInPage);
      setPolls(firstPage);
      setOldestLoadedId(oldestInPage);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  loadPolls();
}, [cluster]);

const handleLoadMore = async () => {
  if (oldestLoadedId === null || oldestLoadedId <= 0n) return;
  setLoadingMore(true);
  try {
    const client = createSolanaClient(cluster);
    const nextNewest = oldestLoadedId - 1n;
    const nextOldest = nextNewest - BigInt(PAGE_SIZE - 1) < 0n ? 0n : nextNewest - BigInt(PAGE_SIZE - 1);
    const nextPage = await fetchPollRange(client, nextNewest, nextOldest);
    setPolls((prev) => [...prev, ...nextPage]);
    setOldestLoadedId(nextOldest);
  } catch (err) {
    console.error(err);
  } finally {
    setLoadingMore(false);
  }
};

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
          {oldestLoadedId !== null && oldestLoadedId > 0n && (
            <button
              onClick={handleLoadMore}
              disabled={loadingMore}
              className="mt-3 w-full rounded-lg border p-2 text-sm disabled:opacity-50"
            >
              {loadingMore ? "Loading..." : "Load more"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
