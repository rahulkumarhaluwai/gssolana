"use client";

import { useState } from "react";
import { toast } from "sonner";

import { useWallet } from "../../lib/wallet/context";
import { useSendTransaction } from "../../lib/hooks/use-send-transaction";
import { createSolanaClient } from "../../lib/solana-client";
import { useCluster } from "../cluster-context";

import {
  getVoteInstructionAsync,
  fetchMaybePollAccount,
  findPollAccountPda,
  fetchAllMaybeCandidateAccount,
  findCandidateAccountPda,
} from "../../generated/voting";

type CandidateOption = {
  name: string;
  votes: bigint;
};

export function VoteCard() {
  const { signer, status } = useWallet();
  const { cluster } = useCluster();
  const { send, isSending } = useSendTransaction();

  const [pollId, setPollId] = useState("");
  const [candidates, setCandidates] = useState<CandidateOption[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState("");
  const [loadingCandidates, setLoadingCandidates] = useState(false);

  const handleLoadCandidates = async () => {
    if (!pollId) {
      toast.error("Enter a poll ID first");
      return;
    }

    setLoadingCandidates(true);
    setCandidates([]);
    setSelectedCandidate("");

    try {
      const client = createSolanaClient(cluster);
      const pollIdBig = BigInt(pollId);

      const [pollAddress] = await findPollAccountPda({ pollId: pollIdBig });
      const maybePoll = await fetchMaybePollAccount(client.rpc, pollAddress);

console.log("DEBUG poll:", JSON.stringify(maybePoll, (k, v) =>
  typeof v === "bigint" ? v.toString() : v, 2));

if (!maybePoll.exists) {
        toast.error("Poll not found");
        return;
      }

      const names = maybePoll.data.candidateNames;

      if (names.length === 0) {
        toast.error("This poll has no candidates yet");
        return;
      }

      const candidateAddresses = await Promise.all(
        names.map((name) =>
          findCandidateAccountPda({ pollId: pollIdBig, candidate: name }).then(
            ([addr]) => addr
          )
        )
      );

      const accounts = await fetchAllMaybeCandidateAccount(
        client.rpc,
        candidateAddresses
      );

      const loaded: CandidateOption[] = accounts
        .map((acc, i) =>
          acc.exists
            ? { name: names[i], votes: acc.data.candidateVotes }
            : null
        )
        .filter((c): c is CandidateOption => c !== null);

      setCandidates(loaded);
    } catch (err) {
      console.error(err);
      toast.error(
        err instanceof Error ? err.message : "Failed to load candidates"
      );
    } finally {
      setLoadingCandidates(false);
    }
  };

  const handleVote = async () => {
    if (!signer) {
      toast.error("Connect wallet first");
      return;
    }

    if (!pollId || !selectedCandidate) {
      toast.error("Select a candidate first");
      return;
    }

    try {
      const instruction = await getVoteInstructionAsync({
        signer,
        pollId: BigInt(pollId),
        candidate: selectedCandidate,
      });

      const signature = await send({ instructions: [instruction] });

      toast.success("Vote submitted!", { description: signature });

      setPollId("");
      setCandidates([]);
      setSelectedCandidate("");
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : "Failed to vote");
    }
  };

  return (
    <div className="rounded-2xl border border-border-low bg-card p-6">
      <h2 className="mb-6 text-2xl font-bold">Vote</h2>

      <div className="space-y-4">
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="Poll ID"
            value={pollId}
            onChange={(e) => {
              setPollId(e.target.value);
              setCandidates([]);
              setSelectedCandidate("");
            }}
            className="w-full rounded-lg border p-3"
          />
          <button
            onClick={handleLoadCandidates}
            disabled={loadingCandidates || !pollId}
            className="whitespace-nowrap rounded-lg border px-4 py-3 disabled:opacity-50"
          >
            {loadingCandidates ? "Loading..." : "Load Candidates"}
          </button>
        </div>

        {candidates.length > 0 && (
          <div className="space-y-2">
            {candidates.map((c) => (
              <label
                key={c.name}
                className={`flex cursor-pointer items-center justify-between rounded-lg border p-3 ${
                  selectedCandidate === c.name
                    ? "border-violet-600 bg-violet-600/10"
                    : "border-border-low"
                }`}
              >
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="candidate"
                    value={c.name}
                    checked={selectedCandidate === c.name}
                    onChange={() => setSelectedCandidate(c.name)}
                  />
                  {c.name}
                </span>
                <span className="text-sm text-muted-foreground">
                  {c.votes.toString()} votes
                </span>
              </label>
            ))}
          </div>
        )}

        <button
          onClick={handleVote}
          disabled={
            isSending ||
            status !== "connected" ||
            !pollId ||
            !selectedCandidate
          }
          className="rounded-lg bg-violet-600 px-5 py-3 text-white disabled:opacity-50"
        >
          {isSending ? "Voting..." : "Vote"}
        </button>
      </div>
    </div>
  );
}
