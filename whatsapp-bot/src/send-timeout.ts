export async function withSendTimeout<T>(operation: Promise<T>, timeoutMs = 20000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(
          "WhatsApp send timed out; delivery status unknown. Check history before retrying.",
        )), timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
