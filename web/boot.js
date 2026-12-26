// Loads app.wasm, sends it the events and applies the ops it returns. What happens is decided in app.blood.
const root = document.documentElement
root.classList.add("js")

const $ = id => document.getElementById(id)

async function boot() {
  const { start } = await import("./wasm.mjs")
  const module = await WebAssembly.compile(await (await fetch("app.wasm")).arrayBuffer())
  const { x, h, put, get } = await start(module)
  const timers = {}
  let files = [], worker, result = ""

  // Sound needs a touch first, that is a rule of the browsers.
  let on = false, audio, clips
  const playing = {}
  const wake = () => {
    if (!on) return
    if (!audio) {
      audio = new AudioContext()
      const names = ["paper", "notch", "tab", "step0", "step1", "step2", "step3", "step4", "step5"]
      const load = async name => [name, await audio.decodeAudioData(await (await fetch(`sounds/${name}.wav`)).arrayBuffer())]
      clips = Promise.all(names.map(load)).then(Object.fromEntries)
      clips.catch(() => {})
    }
    if (audio.state !== "running") audio.resume().catch(() => {})
  }
  const play = async name => {
    if (!on || !audio) return
    const asked = performance.now()
    const buffer = (await clips)[name]
    if (!on || audio.state !== "running" || performance.now() - asked > 400) return
    const node = new AudioBufferSourceNode(audio, { buffer })
    node.connect(audio.destination)
    node.start()
    playing[name] = node
  }

  const run = what => {
    worker?.terminate()
    worker = new Worker("worker.js", { type: "module" })
    worker.onmessage = ({ data }) => { worker.terminate(); result = data.text; send(data.event) }
    worker.onerror = e => { e.preventDefault(); worker.terminate(); send("crashed") }
    worker.postMessage({ module, files: what === "files" ? files : [] })
  }

  const ops = {
    set: (id, name, value) => { $(id)[name] = value },
    attr: (id, name, value) => $(id).setAttribute(name, value),
    after: (ms, event) => { clearTimeout(timers[event]); timers[event] = setTimeout(send, ms, event) },
    center: id => {
      if ($(id).getBoundingClientRect().top > innerHeight * .6) $(id).scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" })
    },
    sound: (value, e) => { on = value === "on"; if (e) wake() },
    save: value => { try { localStorage.setItem("runut-sound", value) } catch {} },
    play: name => { play(name).catch(() => {}) },
    stop: name => playing[name]?.stop(),
    copy: id => navigator.clipboard.writeText($(id).textContent).then(() => send("copied"), () => send("copied no")),
    prevent: e => e.preventDefault(),
    run,
    cancel: () => worker?.terminate(),
    result: id => { $(id).textContent = result },
  }
  function send(text, e) {
    put(new TextEncoder().encode(text))
    for (const [name, ...args] of JSON.parse(get(x.rn_event(h)))) ops[name](...args, e)
  }

  const still = matchMedia("(prefers-reduced-motion:reduce)").matches
  let saved = ""
  try { saved = localStorage.getItem("runut-sound") ?? "" } catch {}
  send(`start ${saved} ${still ? "still" : ""}`)

  for (const type of ["pointerdown", "pointerup", "keydown"]) addEventListener(type, wake, true)
  for (const el of document.querySelectorAll("[data-on]"))
    for (const pair of el.dataset.on.split(" ")) {
      const [type, name] = pair.split(":")
      el.addEventListener(type, e => send(`${name} ${e.key ?? el.value}`, e))
    }

  const take = list => { files = [...list]; send(`files ${files.map(f => f.size).join(" ")}`) }
  $("files").addEventListener("change", e => { take(e.target.files); e.target.value = "" })
  addEventListener("dragover", e => e.preventDefault())
  addEventListener("drop", e => { e.preventDefault(); take(e.dataTransfer.files) })
}

addEventListener("DOMContentLoaded", () => boot().catch(() => root.classList.remove("js")))
