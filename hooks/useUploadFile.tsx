import { useWallet } from "@aptos-labs/wallet-adapter-react";
import { useState } from "react";
import { getShelbyClient } from "@/utils/client";

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function categorizeUploadError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (
    message.includes("Failed to fetch") ||
    message.includes("NetworkError") ||
    message.includes("network error") ||
    message.includes("ERR_NETWORK")
  ) {
    return "Network error. Check your connection and try again.";
  }
  if (message.includes("timeout") || message.includes("Timeout") || message.includes("ETIMEDOUT")) {
    return "Connection timed out. The Shelby RPC may be slow — please try again.";
  }
  if (message.includes("413") || message.includes("too large") || message.includes("Payload Too Large")) {
    return "File is too large to upload to Shelby RPC.";
  }
  if (message.includes("503") || message.includes("Service Unavailable") || message.includes("unavailable")) {
    return "Shelby RPC is temporarily unavailable. Please try again in a moment.";
  }
  if (message.includes("401") || message.includes("403") || message.includes("Unauthorized")) {
    return "Upload authorization failed. Please reconnect your wallet and try again.";
  }
  return message || "Upload to Shelby RPC failed.";
}

interface UseUploadFileReturn {
  uploadFileToRcp: (file: File, uniqueBlobName: string) => Promise<void>;
  isUploading: boolean;
  uploadAttempt: number;
  error: string | null;
}

export const useUploadFile = (): UseUploadFileReturn => {
  const { account, wallet } = useWallet();
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadAttempt, setUploadAttempt] = useState(0);

  const uploadFileToRcp = async (file: File, uniqueBlobName: string) => {
    if (!account || !wallet) {
      throw new Error("Wallet not connected");
    }

    setIsUploading(true);
    setError(null);
    setUploadAttempt(0);

    let lastError: unknown;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        setUploadAttempt(attempt);
        await getShelbyClient().rpc.putBlob({
          account: account.address,
          blobName: uniqueBlobName,
          blobData: new Uint8Array(await file.arrayBuffer()),
        });
        // Success — clear state and return
        setIsUploading(false);
        setUploadAttempt(0);
        return;
      } catch (err) {
        lastError = err;
        const userMessage = categorizeUploadError(err);

        if (attempt < MAX_RETRIES) {
          const delay = BASE_DELAY_MS * 2 ** (attempt - 1); // 1s, 2s, 4s
          setError(`${userMessage} Retrying (${attempt}/${MAX_RETRIES - 1})...`);
          await sleep(delay);
        } else {
          const finalMessage = categorizeUploadError(lastError);
          setError(finalMessage);
          setIsUploading(false);
          throw new Error(finalMessage);
        }
      }
    }
  };

  return {
    uploadFileToRcp,
    isUploading,
    uploadAttempt,
    error,
  };
};
