export default async function start() {
  process.env.PORT = "8793";
  const { mf } = await import("./server.mjs");
  return async () => {
    await mf.dispose();
  };
}
