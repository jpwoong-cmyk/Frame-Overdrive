import {page} from './pages.mjs'
import {corePanel} from './core.mjs'
corePanel({onClose:()=>location.assign(page('login.html').href)})
