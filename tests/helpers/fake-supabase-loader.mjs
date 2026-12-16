// Test-only module hook: resolves '@supabase/supabase-js' to an in-memory
// fake, so the route can be exercised without network or installed packages.
export async function resolve(specifier, context, next) {
  if (specifier === '@supabase/supabase-js') return { url: new URL('./fake-supabase.mjs', import.meta.url).href, shortCircuit: true };
  return next(specifier, context);
}
