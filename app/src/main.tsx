import './avatar-pack/welcome' // first: it takes a private key out of the address
import { createRoot } from 'react-dom/client'
import App from './App'
import './theme/index.css'
import {installWorldInput} from './plugs/world-input'
import {playgroundOrigin} from './plugs/playground-auth'

installWorldInput(playgroundOrigin)

const start=()=>createRoot(document.getElementById("root")!).render(<App />)
// ?measure: what a world costs on this very device. The numbers stay on the page.
if(new URLSearchParams(location.search).has('measure'))void import('./shared/graphics/meter').then(m=>m.showMeter(m.installMeter())).finally(start)
else start()
