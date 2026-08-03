"use client";

import { useState } from "react";
import { toast } from "sonner";

import { useWallet } from "../../lib/wallet/context";
import { useSendTransaction } from "../../lib/hooks/use-send-transaction";

import { getVoteInstructionAsync } from "../../generated/voting";

export function VoteCard() {
  const { signer, status } = useWallet();
  const { send, isSending } = useSendTransaction();

  const [pollId, setPollId] = useState("");
  const [candidate, setCandidate] = useState("");

  const handleVote = async () => {
    if (!signer) {
      toast.error("Connect wallet first");
      return;
    }

    if (!pollId || !candidate) {
      toast.error("Fill all fields");
      return;
    }

    try {
      const instruction = await getVoteInstructionAsync({
        signer,
        pollId: BigInt(pollId),
        candidate,
      });

      const signature = await send({
        instructions: [instruction],
      });

      toast.success("Vote submitted!");

      console.log(signature);

      setPollId("");
      setCandidate("");
    } catch (err) {
      console.error(err);
      toast.error("Failed to vote");
    }
  };

  return (
    <div className="rounded-2xl border border-border-low bg-card p-6">
      <h2 className="mb-6 text-2xl font-bold">Vote</h2>

      <div className="space-y-4">
        <input
          type="number"
          placeholder="Poll ID"
          value={pollId}
          onChange={(e) => setPollId(e.target.value)}
          className="w-full rounded-lg border p-3"
        />

        <input
          placeholder="Candidate Name"
          value={candidate}
          onChange={(e) => setCandidate(e.target.value)}
          className="w-full rounded-lg border p-3"
        />

        <button
          onClick={handleVote}
          disabled={
            isSending ||
            status !== "connected" ||
            !pollId ||
            !candidate
          }
          className="rounded-lg bg-violet-600 px-5 py-3 text-white disabled:opacity-50"
        >
          {isSending ? "Voting..." : "Vote"}
        </button>
      </div>
    </div>
  );
}