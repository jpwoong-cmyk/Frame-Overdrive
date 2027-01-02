import {page} from './pages.mjs'
import {corePanel} from './core.mjs'
import {eraseOldPilots} from './save-keys.mjs'
eraseOldPilots()
corePanel({onClose:()=>location.assign(page('login.html').href)})
