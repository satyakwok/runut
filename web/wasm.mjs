// Starts app.wasm. `put` fills its input, `get` copies a result out.
export async function start(module) {
  const x = (await WebAssembly.instantiate(module)).exports
  x.__wasm_call_ctors?.()
  const h = x.rn_open()
  const bytes = span => new Uint8Array(x.memory.buffer, Number(BigInt.asUintN(32, span)), Number(BigInt.asUintN(64, span) >> 32n))
  const put = (...parts) => {
    const room = bytes(x.rn_in(h, parts.reduce((n, p) => n + p.length, 0)))
    let at = 0
    for (const p of parts) { room.set(p, at); at += p.length }
  }
  return { x, h, put, get: span => new TextDecoder().decode(bytes(span)) }
}
