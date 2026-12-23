import { CLICK_ACTIONS, MODULE_ID, TOOLTIP_ELEMENTS } from '../config.js'

export class BaseSystemAdapter {
    get settingChoices() {
        return {
            ClickActions: {
                [CLICK_ACTIONS.NOTHING]: `${MODULE_ID}.SettingChoices.ClickActions.Nothing`,
                [CLICK_ACTIONS.DISABLE]: `${MODULE_ID}.SettingChoices.ClickActions.Disable`,
                [CLICK_ACTIONS.DELETE]: `${MODULE_ID}.SettingChoices.ClickActions.Delete`,
            },
            TooltipElements: {
                [TOOLTIP_ELEMENTS.DURATION]: { label: `${MODULE_ID}.SettingChoices.TooltipElements.Duration` },
                [TOOLTIP_ELEMENTS.DESCRIPTION]: { label: `${MODULE_ID}.SettingChoices.TooltipElements.Description` },
                [TOOLTIP_ELEMENTS.SOURCE]: { label: `${MODULE_ID}.SettingChoices.TooltipElements.Source` },
            },
        }
    }

    /** Must match the list Token#_drawEffects draws: icons are matched to effects by index and image. */
    getActiveEffects(token) {
        const { ALWAYS, CONDITIONAL } = CONST.ACTIVE_EFFECT_SHOW_ICON
        const applied = token.actor?.appliedEffects ?? []
        return applied.filter((e) => e.showIcon === ALWAYS || (e.showIcon === CONDITIONAL && e.isTemporary))
    }

    formatDuration(effect) {
        if (!effect.duration) return ''
        if (effect.duration.expired) return _loc(`${MODULE_ID}.TimeExpired`)
        if (!effect.isTemporary) return _loc(`${MODULE_ID}.TimeUnlimited`)
        return effect.duration.label || ''
    }
}
