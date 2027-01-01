import {corePanel} from './core.mjs'
corePanel({onClose:()=>location.assign(new URL('login.html'+location.search,location.href).href)})
