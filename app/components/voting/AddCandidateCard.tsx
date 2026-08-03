"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useWallet } from "../../lib/wallet/context";
import { useSendTransaction } from "../../lib/hooks/use-send-transaction";
import { parseTransactionError } from "../../lib/errors";
import { getInitializeCandidateInstructionAsync } from "../../generated/voting";

export function AddCandidateCard() {
  const { signer, status } = useWallet();
  const { send, isSending } = useSendTransaction();

  const [pollId, setPollId] = useState("");
  const [candidate, setCandidate] = useState("");

  const handleAddCandidate = async () => {
    if (!signer) {
      toast.error("Connect wallet first");
      return;
    }

    if (!pollId || !candidate) {
      toast.error("Fill all fields");
      return;
    }

    try {
      const instruction = await getInitializeCandidateInstructionAsync({
        signer,
        pollId: BigInt(pollId),
        candidate,
      });

      const signature = await send({ instructions: [instruction] });

      toast.success("Candidate added!", { description: signature });

      setCandidate("");
    } catch (err) {
      console.error(err);
      toast.error(parseTransactionError(err));
    }
  };

  return (
    <div className="rounded-2xl border border-border-low bg-card p-6">
      <h2 className="mb-2 text-2xl font-bold">Add Candidate</h2>
      <p className="mb-6 text-sm text-muted-foreground">
        Only the poll&apos;s creator can add candidates. Max 10 candidates
        per poll.
      </p>

      <div className="space-y-4">
        <input
          type="number"
          className="w-full rounded-lg border p-3"
          placeholder="Poll ID"
          value={pollId}
          onChange={(e) => setPollId(e.target.value)}
        />

        <input
          className="w-full rounded-lg border p-3"
          placeholder="Candidate name"
          maxLength={32}
          value={candidate}
          onChange={(e) => setCandidate(e.target.value)}
        />

        <button
          onClick={handleAddCandidate}
          disabled={
            isSending || status !== "connected" || !pollId || !candidate
          }
          className="rounded-lg bg-violet-600 px-5 py-3 text-white disabled:opacity-50"
        >
          {isSending ? "Adding..." : "Add Candidate"}
        </button>
      </div>
    </div>
  );
}
