import { FLAGS, MODULE_ID, SETTING } from './config.js'
import { computeEffectOrbit } from './effectOrbit.js'
import { renderIconContainer } from './renderIconContainer.js'
import { getSettingName } from './settings.js'
import { getSystemAdapter } from './systems/systemAdapter.js'
import { drawStatusCounter } from './integrations/statusIconCounters.js'

const REDRAW_EFFECTS_SETTINGS = [
    SETTING.EFFECT_SHAPE,
    SETTING.EFFECT_BG_COLOR,
    SETTING.EFFECT_BORDER_COLOR,
    SETTING.EFFECT_SIZE_MULTIPLIER,
    SETTING.EFFECT_OPACITY,
    SETTING.ORBIT_SPACING,
    SETTING.ORBIT_START_ANGLE,
    SETTING.ORBIT_BASE_RADIUS_MULTIPLIER,
    SETTING.ORBIT_REVERSE_DIRECTION,
    SETTING.ORBIT_SHAPE,
]

export class EffectManager {
    _adapter = null

    constructor() {
        this._adapter = getSystemAdapter()

        this._registerHooks()
    }

    static refreshAllTokens() {
        if (!canvas?.tokens?.placeables) return
        for (const token of canvas.tokens.placeables) {
            if (token.effects) token.renderFlags.set({ redrawEffects: true })
        }
    }

    rememberDrawnEffects(token) {
        token[FLAGS.DRAWN_EFFECTS] = this._adapter.getActiveEffects(token)
    }

    static findEffect(effects, index, img) {
        if (!img) return null
        if (effects[index]?.img === img) return effects[index]
        const sameImg = effects.filter((e) => e?.img === img)
        return sameImg.length === 1 ? sameImg[0] : null
    }

    applyToToken(token) {
        if (!token?.effects) return
        const bg = token.effects.bg
        if (!bg) return
        bg.clear()

        const effectSprites = token.effects.children.filter((c) => {
            if (c === bg || c === token.effects.overlay) return false
            return (!c[FLAGS.IS_PROCESSED] && c instanceof PIXI.Sprite) || c[FLAGS.IS_CONTAINER]
        })
        if (!effectSprites.length) return

        const drawnEffects = token[FLAGS.DRAWN_EFFECTS] ?? []
        const positions = computeEffectOrbit(token, effectSprites.length)
        if (!positions) return
        token[FLAGS.ORBIT_REACH] = positions.reach

        for (let i = 0; i < effectSprites.length; i++) {
            let sprite = effectSprites[i]
            const pos = positions.list[i]

            if (sprite instanceof PIXI.Sprite && !sprite[FLAGS.IS_PROCESSED]) {
                sprite[FLAGS.IS_PROCESSED] = true
                const container = renderIconContainer(sprite, positions.uiScale, positions.iconSize)
                container[FLAGS.IMG] = sprite[FLAGS.IMG]
                token.effects.removeChild(sprite)
                token.effects.addChild(container)
                sprite = container
            }

            sprite.position.set(pos.x, pos.y)
            sprite[FLAGS.BASE_SCALE] = positions.iconSize / sprite[FLAGS.ICON_SIZE]
            sprite.scale.set(sprite[FLAGS.BASE_SCALE])
            sprite[FLAGS.EFFECT] = EffectManager.findEffect(drawnEffects, sprite.zIndex, sprite[FLAGS.IMG])
            drawStatusCounter(sprite, sprite[FLAGS.EFFECT], sprite[FLAGS.ICON_SIZE])
        }
        token.effects.sortChildren()
    }

    _registerHooks() {
        Hooks.on('clientSettingChanged', this._onClientSettingChanged.bind(this))
    }

    _onClientSettingChanged(settingKey) {
        if (!settingKey.startsWith(`${MODULE_ID}.`)) return
        const mustRedrawEffects = REDRAW_EFFECTS_SETTINGS.includes(getSettingName(settingKey))

        if (mustRedrawEffects) {
            EffectManager.refreshAllTokens()
        }
    }
}
