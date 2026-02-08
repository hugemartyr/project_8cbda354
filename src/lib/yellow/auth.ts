/*
// @ts-nocheck
// import { Client } from "yellow-ts";
import { createWalletClient, http, WalletClient } from "viem";
import { mnemonicToAccount } from "viem/accounts";
import { mainnet } from "viem/chains";
import {
  createAppSessionMessage,
  createChallengeStateSigner,
  createMessageSigner,
  RPCResponse
} from "@erc7824/nitrolite";
import { generateSessionKey } from "./utils";
import { CLEARNODE_URL, SCOPE, SESSION_DURATION, DEFAULT_ALLOWANCES } from "./config";

interface AuthResponse {
  sessionId: string;
  sessionPrivateKey: `0x${string}`;
}

export async function authenticateWallet(mnemonic: string): Promise<AuthResponse> {
  const account = mnemonicToAccount(mnemonic);
  const { address: sessionPublicKey, privateKey: sessionPrivateKey } = generateSessionKey();

  const walletClient = createWalletClient({
    account,
    chain: mainnet,
    transport: http(),
  });

  return { sessionId: "placeholder", sessionPrivateKey };
}
*/
export const placeholder = true;
