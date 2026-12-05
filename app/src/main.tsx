import { createRoot } from 'react-dom/client'
import App from './App'
import './theme/index.css'
import {installWorldInput} from './plugs/world-input'
import {playgroundOrigin} from './plugs/playground-auth'

installWorldInput(playgroundOrigin)

createRoot(document.getElementById("root")!).render(<App />);
