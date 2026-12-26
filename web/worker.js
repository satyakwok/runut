// One run of runut. A new worker is made for each run, so a crash cannot break the page.
import { start } from "./wasm.mjs"

onmessage = async ({ data: { module, files } }) => {
  const { x, h, put, get } = await start(module)
  try {
    for (const f of files) {
      const name = new TextEncoder().encode(f.name)
      put(new Uint8Array(await f.arrayBuffer()), name)
      x.rn_file(h, name.length)
    }
  } catch (e) {
    if (e instanceof DOMException) return postMessage({ event: "unreadable" })
    throw e
  }
  const from = performance.now()
  const text = get(x.rn_run(h))
  postMessage({ event: `done ${Math.round(performance.now() - from)}`, text })
}
