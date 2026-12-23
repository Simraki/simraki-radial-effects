import { getSetting } from './settings.js'
import { CLICK_ACTIONS, FLAGS, MODULE_ID, SETTING } from './config.js'
import { hoverAnimate } from './hoverAnimate.js'

export class InteractionHandler {
    static THROTTLE_MS = 16

    constructor(tooltipManager) {
        this.tooltipManager = tooltipManager
        this.hoveredHit = null
        this.installed = false
        this.cursorChanged = false

        this._onPointerDown = this.onPointerDown.bind(this)
        this._onPointerMove = foundry.utils.throttle(this.onPointerMove.bind(this), InteractionHandler.THROTTLE_MS)
    }

    install() {
        this.hoveredHit = null
        if (!canvas?.app?.stage || this.installed) return
        const stage = canvas.app.stage
        stage.eventMode = 'static'
        stage.addEventListener('pointerdown', this._onPointerDown, { capture: true })
        stage.addEventListener('pointermove', this._onPointerMove, { capture: true })
        this.installed = true
    }

    uninstall() {
        const stage = canvas?.app?.stage
        if (this.installed && stage) {
            stage.removeEventListener('pointerdown', this._onPointerDown, { capture: true })
            stage.removeEventListener('pointermove', this._onPointerMove, { capture: true })
        }
        this.installed = false
        this.clearHover()
        this.tooltipManager.hide()
    }

    onPointerDown(event) {
        if (event.button !== 0 || !this._isPointerOverCanvas(event)) return
        if (this._isAltRequired(event)) return

        const hit = this._hitTest(event.global)
        if (!hit) return
        const action = this._getClickAction(hit)
        if (action === CLICK_ACTIONS.NOTHING) return

        event.stopPropagation?.()
        event.stopImmediatePropagation?.()
        event.nativeEvent?.stopPropagation?.()

        this._performClickAction(hit, action)
        this.clearHover()
        this.tooltipManager.hide()
    }

    _performClickAction({ effect, token }, action) {
        if (action === CLICK_ACTIONS.DELETE) {
            if (this._isItemEffect(effect, token)) {
                ui.notifications.warn(_loc(`${MODULE_ID}.Notifications.CannotDeleteItemEffect`))
                return
            }
            void effect.delete()
        } else if (action === CLICK_ACTIONS.DISABLE) {
            void effect.update({ disabled: !effect.disabled })
        }
    }

    onPointerMove(event) {
        if (canvas.tokens._draggedToken) {
            this.clearHover()
            return
        }
        if (!this._isPointerOverCanvas(event)) {
            this.clearHover()
            return
        }

        if (this._isAltRequired(event)) {
            this.clearHover()
            return
        }

        const hit = this._hitTest(event.global)
        if (!hit) {
            this.clearHover()
            return
        }
        if (hit.token.movementAnimationPromise) return

        if (this.hoveredHit?.sprite !== hit.sprite) {
            if (this.hoveredHit?.sprite) hoverAnimate(this.hoveredHit.sprite)
            hoverAnimate(hit.sprite, true)
            this.hoveredHit = hit
        }

        const action = this._getClickAction(hit)
        this._togglePointerCursor(action !== CLICK_ACTIONS.NOTHING)
        const isRefused = action === CLICK_ACTIONS.DELETE && this._isItemEffect(hit.effect, hit.token)
        this.tooltipManager.scheduleShow(hit, event, isRefused ? CLICK_ACTIONS.NOTHING : action)
    }

    clearHover() {
        if (!this.hoveredHit) return
        hoverAnimate(this.hoveredHit.sprite)
        this.hoveredHit = null
        this._togglePointerCursor(false)
        this.tooltipManager.leave()
    }

    _togglePointerCursor(isPointer) {
        const events = canvas?.app?.renderer?.events
        if (!events) return
        if (isPointer) {
            events.domElement.style.cursor = 'pointer'
        } else if (this.cursorChanged) {
            const mode = events.currentCursor
            events.currentCursor = null
            events.setCursor(mode)
        }
        this.cursorChanged = isPointer
    }

    _isPointerOverCanvas(event) {
        const view = canvas?.app?.view
        const target = event.nativeEvent?.target
        return !view || !target || view === target
    }

    _isAltRequired(event) {
        return getSetting(SETTING.INTERACTION_REQUIRE_ALT) && !event.altKey
    }

    _getClickAction({ effect, token }) {
        if (!canvas.tokens.active || !token.isOwner) return CLICK_ACTIONS.NOTHING
        if (!effect.collection?.has(effect.id)) return CLICK_ACTIONS.NOTHING
        const action = getSetting(game.user.isGM ? SETTING.CLICK_ACTION_GM : SETTING.CLICK_ACTION_OWNER)
        const permission = action === CLICK_ACTIONS.DELETE ? 'delete' : 'update'
        return effect.canUserModify(game.user, permission) ? action : CLICK_ACTIONS.NOTHING
    }

    _isItemEffect(effect, token) {
        return effect.parent !== token.actor
    }

    _hitTest(globalPoint) {
        if (!globalPoint || !canvas?.tokens) return null
        const canvasPoint = canvas.stage.toLocal(globalPoint)
        for (const token of canvas.tokens.placeables) {
            if (!token.visible || !token.effects?.visible || !token.effects.children.length) continue
            const center = token.center
            const distance = Math.hypot(canvasPoint.x - center.x, canvasPoint.y - center.y)
            if (!(distance <= token[FLAGS.ORBIT_REACH])) continue
            const localPoint = token.effects.toLocal(globalPoint)
            for (const sprite of token.effects.children) {
                const effect = sprite[FLAGS.EFFECT]
                const iconSize = sprite[FLAGS.ICON_SIZE]
                if (!effect || !iconSize || !sprite.parent) continue
                const radius = 0.6 * iconSize * sprite.scale.x
                const dx = localPoint.x - sprite.position.x
                const dy = localPoint.y - sprite.position.y
                if (dx * dx + dy * dy <= radius * radius) {
                    return { sprite, effect, token }
                }
            }
        }
        return null
    }
}
