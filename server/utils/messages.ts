/** Keep what a visitor sent (workers/messages). Fails out loud, so nobody is told "Sent" when it was not. */
export async function saveMessage(env: any, message: { id: string, kind: string, email: string, createdAt: string }) {
  try {
    await env.MESSAGES.save(message);
  } catch (error) {
    console.error("message not saved", error);
    throw createError({
      statusCode: 503,
      statusMessage: "Messages cannot be saved right now.",
    });
  }
}
