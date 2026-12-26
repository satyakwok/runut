// node web/check.mjs APP_WASM RUNUT LOG...: the wasm build must print the same as the native program.
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { basename, dirname, resolve } from "node:path"
import { start } from "./wasm.mjs"

const [wasm, runut, ...logs] = process.argv.slice(2)
const module = await WebAssembly.compile(readFileSync(wasm))
if (WebAssembly.Module.imports(module).length > 0) throw new Error("app.wasm must not import anything")
for (const log of logs) {
  const { x, h, put, get } = await start(module)
  const name = Buffer.from(basename(log))
  put(readFileSync(log), name)
  x.rn_file(h, name.length)
  const native = execFileSync(resolve(runut), [basename(log)], { cwd: dirname(log), encoding: "utf8", maxBuffer: 2 ** 28 })
  if (get(x.rn_run(h)) !== native) throw new Error(`${log}: the output differs`)
  console.log(`same output: ${log}`)
}
