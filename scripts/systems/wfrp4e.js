import { BaseSystemAdapter } from './base.js'

export class WFRP4eAdapter extends BaseSystemAdapter {
    getActiveEffects(token) {
        // The system overrides Token#_drawEffects to draw these instead of the applied effects
        return token.actor?.temporaryEffects ?? []
    }
}
