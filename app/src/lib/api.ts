// On the web the API is same-origin, so the base is empty. The Android build
// (vite --mode android) sets it to the deployed site in .env.android.
const API_BASE = import.meta.env.VITE_API_BASE ?? ''

export async function postJson(path: string, body: unknown): Promise<Response> {
  try {
    return await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error("Couldn't reach the Curious Cat server. Check your internet connection and try again.")
  }
}
