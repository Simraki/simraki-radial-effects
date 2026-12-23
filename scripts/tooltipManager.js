import { getSetting } from './settings.js'
import { CLICK_ACTIONS, MODULE_ID, SETTING, TOOLTIP_ELEMENTS, TOOLTIP_VISIBILITY_MODES } from './config.js'
import { getSystemAdapter } from './systems/systemAdapter.js'

const PIN_DELAY = 1000
const PINNED_CLOSE_DELAY = 400

const PIN_PROGRESS_HTML = `<svg class="sre-tooltip__pin-progress" viewBox="0 0 16 16" aria-hidden="true">
    <circle cx="8" cy="8" r="6" />
    <circle cx="8" cy="8" r="6" pathLength="1" />
</svg>`

export class TooltipManager {
    _el = null
    _timeoutId = null
    _pinTimeoutId = null
    _closeTimeoutId = null
    _isPinned = false
    _pointer = { x: 0, y: 0 }
    _currentEffect = null
    _adapter = null

    constructor() {
        this._adapter = getSystemAdapter()
    }

    get isShown() {
        return this._el?.style.display === 'block'
    }

    get isScheduled() {
        return !!this._timeoutId
    }

    _create() {
        this._el = document.createElement('div')
        this._el.classList.add('sre-tooltip')
        this._el.style.setProperty('--sre-tooltip-pin-delay', `${PIN_DELAY}ms`)
        this._el.addEventListener('mouseleave', () => this.hide())
        const container = document.getElementById('interface') || document.body
        container.appendChild(this._el)
    }

    scheduleShow(hit, event, clickAction) {
        if (!this._shouldShowFor(hit.token)) {
            this.leave()
            return
        }

        const isSameEffect = this._currentEffect === hit.effect
        if (this._isPinned) {
            if (isSameEffect) this._cancelClose()
            else this._scheduleClose()
            return
        }

        this._pointer = { x: event.nativeEvent.clientX, y: event.nativeEvent.clientY }

        if (isSameEffect) {
            if (this.isShown) this._updatePosition()
            return
        }

        if (this.isShown) {
            void this._show(hit.effect, clickAction)
            return
        }

        this._currentEffect = null
        this._removeTimeout()
        this._timeoutId = setTimeout(() => {
            this._timeoutId = null
            void this._show(hit.effect, clickAction)
        }, getSetting(SETTING.TOOLTIP_DELAY))
    }

    leave() {
        if (this._isPinned) this._scheduleClose()
        else this.hide()
    }

    hide() {
        this._removeTimeout()
        this._cancelClose()
        clearTimeout(this._pinTimeoutId)
        this._isPinned = false
        this._currentEffect = null
        if (!this._el) return
        this._el.classList.remove('sre-tooltip--pinned')
        this._el.style.display = 'none'
    }

    _pin() {
        this._isPinned = true
        this._el.classList.add('sre-tooltip--pinned')
    }

    _scheduleClose() {
        if (this._closeTimeoutId) return
        this._closeTimeoutId = setTimeout(() => {
            this._closeTimeoutId = null
            // While the pointer is inside, the tooltip closes on mouseleave instead
            if (!this._el?.matches(':hover')) this.hide()
        }, PINNED_CLOSE_DELAY)
    }

    _cancelClose() {
        clearTimeout(this._closeTimeoutId)
        this._closeTimeoutId = null
    }

    _updatePosition() {
        const { x, y } = this._pointer
        const { offsetWidth, offsetHeight } = this._el
        let left = x + 16
        let top = y + 16
        if (left + offsetWidth > window.innerWidth) left = x - offsetWidth - 16
        if (top + offsetHeight > window.innerHeight) top = y - offsetHeight - 16
        this._el.style.left = `${Math.max(0, left)}px`
        this._el.style.top = `${Math.max(0, top)}px`
    }

    async _show(effect, clickAction) {
        if (!effect) return

        clearTimeout(this._pinTimeoutId)
        this._currentEffect = effect
        const data = await this._getEffectData(effect)
        if (this._currentEffect !== effect) return

        const escape = (value) => foundry.utils.escapeHTML(String(value ?? ''))
        const safeName = escape(typeof effect.name === 'string' ? effect.name : '')
        let html = `<div class="sre-tooltip__title">${safeName}</div>`
        if (data.duration) {
            const durationText = _loc(`${MODULE_ID}.Duration`)
            html += `<div class="sre-tooltip__duration">${durationText}: ${escape(data.duration)}</div>`
        }
        if (data.source) {
            const sourceText = _loc(`${MODULE_ID}.Source`)
            html += `<div class="sre-tooltip__source">${sourceText}: ${escape(data.source)}</div>`
        }
        if (data.description) {
            html += `<div class="sre-tooltip__description">${data.description}</div>`
            html += PIN_PROGRESS_HTML
        }
        if (clickAction !== CLICK_ACTIONS.NOTHING) {
            html += `<div class="sre-tooltip__click">${_loc(`${MODULE_ID}.ClickHint.${clickAction}`)}</div>`
        }
        if (!this._el) this._create()
        this._el.style.setProperty('--sre-tooltip-bg-color', getSetting(SETTING.EFFECT_BG_COLOR).css)
        this._el.style.setProperty('--sre-tooltip-border-color', getSetting(SETTING.EFFECT_BORDER_COLOR).css)
        this._el.innerHTML = html
        this._el.style.display = 'block'
        this._el.scrollTop = 0
        this._updatePosition()

        clearTimeout(this._pinTimeoutId)
        if (data.description) this._pinTimeoutId = setTimeout(() => this._pin(), PIN_DELAY)
    }

    async _getEffectData(effect) {
        const allowed = getSetting(game.user.isGM ? SETTING.TOOLTIP_ELEMENTS_GM : SETTING.TOOLTIP_ELEMENTS_PLAYER)
        const result = { description: '', duration: '', source: '' }
        if (allowed.has(TOOLTIP_ELEMENTS.DESCRIPTION) && effect.description) {
            result.description = await CONFIG.ux.TextEditor.enrichHTML(effect.description, { relativeTo: effect })
        }
        if (allowed.has(TOOLTIP_ELEMENTS.DURATION)) {
            result.duration = this._adapter.formatDuration(effect)
        }
        if (allowed.has(TOOLTIP_ELEMENTS.SOURCE)) {
            result.source = effect.sourceName
        }
        return result
    }

    _shouldShowFor(token) {
        const mode = getSetting(SETTING.TOOLTIP_VISIBILITY_MODE)
        if (mode === TOOLTIP_VISIBILITY_MODES.DISABLE) return false

        if (game.user.isGM) return true
        if (mode === TOOLTIP_VISIBILITY_MODES.GM_ONLY) return false

        if (token.isOwner) return true
        if (mode === TOOLTIP_VISIBILITY_MODES.OWNERS_ONLY) return false

        if (token.actor?.hasPlayerOwner) return true
        if (mode === TOOLTIP_VISIBILITY_MODES.ANY_PLAYER) return false

        const disposition = token.document?.disposition
        const isFriendly = disposition === CONST.TOKEN_DISPOSITIONS.FRIENDLY
        const isNeutral = disposition === CONST.TOKEN_DISPOSITIONS.NEUTRAL
        if (isFriendly || isNeutral) return true
        if (mode === TOOLTIP_VISIBILITY_MODES.FRIENDLY_NEUTRAL) return false

        // const isSecret = disposition === CONST.TOKEN_DISPOSITIONS.SECRET
        // if (isSecret) return false

        return mode === TOOLTIP_VISIBILITY_MODES.EVERYONE
    }

    _removeTimeout() {
        if (this.isScheduled) {
            clearTimeout(this._timeoutId)
            this._timeoutId = null
        }
    }
}
