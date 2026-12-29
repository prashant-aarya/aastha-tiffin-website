import { createRoot } from 'react-dom/client'
import '@fontsource/rozha-one/latin-400.css'
import '@fontsource/rozha-one/devanagari-400.css'
import '@fontsource/mukta/latin-400.css'
import '@fontsource/mukta/latin-600.css'
import '@fontsource/mukta/devanagari-400.css'
import '@fontsource/mukta/devanagari-600.css'
import './index.css'
import TiffinExperience from './experience/TiffinExperience.jsx'
import { Intro } from './site/Intro.jsx'
import Site from './site/Site.jsx'

// The hero title holds its entrance until the opening scene has cleared (see `.intro` in index.css).
document.documentElement.classList.add('intro')
createRoot(document.getElementById('root')).render(<><Intro /><Site film={<TiffinExperience />} /></>)
