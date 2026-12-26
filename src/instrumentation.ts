export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { logAiBootStatus } = await import("./lib/server/llm");
    logAiBootStatus();
  }
}
