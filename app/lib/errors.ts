import {
  isSolanaError,
  SOLANA_ERROR__INSTRUCTION_ERROR__CUSTOM,
} from "@solana/kit";
import {
  getVaultErrorMessage,
  VAULT_ERROR__VAULT_ALREADY_EXISTS,
  VAULT_ERROR__INVALID_AMOUNT,
  type VaultError,
} from "../generated/vault";

const VAULT_ERROR_CODES: Record<number, VaultError> = {
  [VAULT_ERROR__VAULT_ALREADY_EXISTS]: VAULT_ERROR__VAULT_ALREADY_EXISTS,
  [VAULT_ERROR__INVALID_AMOUNT]: VAULT_ERROR__INVALID_AMOUNT,
};
const ANCHOR_BUILTIN_ERRORS: Record<number, string> = {
  3012: "That account doesn't exist. Double-check the poll ID.",
  3007: "Account already exists.",
  2006: "You're not authorized to do that.",
};

export function parseTransactionError(err: unknown): string {
  // Wallet rejection (comes from wallet-standard, not a SolanaError)
  if (err instanceof Error && err.message.includes("User rejected")) {
    return "Transaction was rejected by the wallet.";
  }

  // Anchor custom program errors — use the Codama-generated error messages.
  // The real error is often nested inside err.cause (preflight simulation
  // wraps it), so walk the cause chain instead of only checking the top-level err.
  let current: unknown = err;
  while (current) {
    if (
      isSolanaError(current, SOLANA_ERROR__INSTRUCTION_ERROR__CUSTOM) &&
      typeof current.context?.code === "number"
    ) {
      const code = current.context.code;

      const vaultError = VAULT_ERROR_CODES[code];
      if (vaultError !== undefined) {
        return getVaultErrorMessage(vaultError);
      }

      const builtinMessage = ANCHOR_BUILTIN_ERRORS[code];
      if (builtinMessage !== undefined) {
        return builtinMessage;
      }
      break;
    }
    current = current instanceof Error ? current.cause : undefined;
  }

  // For all other errors, kit's SolanaError already has readable messages.
  // Walk the cause chain to find the deepest message.
  const message = getDeepestMessage(err);
  return message.length > 200 ? `${message.slice(0, 200)}...` : message;
}

function getDeepestMessage(err: unknown): string {
  let deepest = err instanceof Error ? err.message : String(err);
  let current: unknown = err;

  while (current instanceof Error && current.cause) {
    current = current.cause;
    if (current instanceof Error) {
      deepest = current.message;
    }
  }

  return deepest;
}
