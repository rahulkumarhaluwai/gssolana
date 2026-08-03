"use client";
import { toast } from "sonner";
import { useWallet } from "../../lib/wallet/context";
import { useSendTransaction } from "../../lib/hooks/use-send-transaction";
import { createSolanaClient } from "../../lib/solana-client";
import { useCluster } from "../cluster-context";

import {
  getInitPollInstructionAsync,
  getInitializeRegistryInstructionAsync,
  fetchMaybePollRegistry,
  findPollRegistryPda,
} from "../../generated/voting";
import { useState } from "react";

export function CreatePollCard() {
  const { signer, status } = useWallet();
  const { cluster } = useCluster();
  const { send, isSending } = useSendTransaction();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  const handleCreatePoll = async () => {
    if (!name || !description || !start || !end) {
      toast.error("Please fill all fields");
      return;
    }

    if (new Date(end) <= new Date(start)) {
      toast.error("End time must be after start time");
      return;
    }
    if (!signer) {
      toast.error("Connect wallet first");
      return;
    }

    try {
      const client = createSolanaClient(cluster);

      // Registry holds the next sequential poll_id. If it doesn't exist yet
      // (first poll ever created on this cluster), initialize it first.
      const [registryAddress] = await findPollRegistryPda();
      const maybeRegistry = await fetchMaybePollRegistry(
        client.rpc,
        registryAddress
      );

      let pollId: bigint;
      const instructions = [];

      if (!maybeRegistry.exists) {
        const initRegistryIx = await getInitializeRegistryInstructionAsync({
          signer,
        });
        instructions.push(initRegistryIx);
        pollId = 0n;
      } else {
        pollId = maybeRegistry.data.count;
      }

      const startTime = BigInt(Math.floor(new Date(start).getTime() / 1000));
      const endTime = BigInt(Math.floor(new Date(end).getTime() / 1000));

      const initPollIx = await getInitPollInstructionAsync({
        signer,
        pollId,
        start: startTime,
        end: endTime,
        name,
        description,
      });
      instructions.push(initPollIx);
      console.log("DEBUG instructions:", JSON.stringify(instructions.map(ix => ({
  program: ix.programAddress,
  dataHex: Buffer.from(ix.data).toString("hex"),
})), null, 2));
      const signature = await send({ instructions });

      toast.success("Poll created!", {
        description: signature,
      });

      console.log(signature);

      setName("");
      setDescription("");
      setStart("");
      setEnd("");
    } catch (err) {
      console.error(err);
      toast.error(
        err instanceof Error ? err.message : "Failed to create poll"
      );
    }
  };

  return (
    <div className="rounded-2xl border border-border-low bg-card p-6">
      <h2 className="mb-6 text-2xl font-bold">Create Poll</h2>

      <div className="space-y-4">
        <input
          className="w-full rounded-lg border p-3"
          placeholder="Poll name"
          maxLength={32}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <textarea
          className="w-full rounded-lg border p-3"
          placeholder="Description"
          maxLength={280}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <input
          className="w-full rounded-lg border p-3"
          type="datetime-local"
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />

        <input
          className="w-full rounded-lg border p-3"
          type="datetime-local"
          value={end}
          onChange={(e) => setEnd(e.target.value)}
        />

        <button
          onClick={handleCreatePoll}
          disabled={
            isSending ||
            status !== "connected" ||
            !name ||
            !description ||
            !start ||
            !end
          }
          className="rounded-lg bg-violet-600 px-5 py-3 text-white disabled:opacity-50"
        >
          {isSending ? "Creating..." : "Create Poll"}
        </button>
      </div>
    </div>
  );
}
