// In-memory stand-in for the Supabase client. Records every rpc call; each
// test sets globalThis.__fakeRpc to decide the responses.
export const calls = [];
export function createClient(url, key, options) {
  calls.push({ type: 'client', url, key, options });
  return {
    rpc: async (name, args) => {
      calls.push({ type: 'rpc', name, args });
      const handler = globalThis.__fakeRpc || (() => ({ data: null, error: null }));
      return handler(name, args);
    },
    from: () => { throw new Error('direct table access is not allowed in the route'); }
  };
}
