// SPDX-License-Identifier: GPL-3.0-or-later

import Clutter from 'gi://Clutter';
import Cogl from 'gi://Cogl';
import GObject from 'gi://GObject';
import St from 'gi://St';

import * as Config from 'resource:///org/gnome/shell/misc/config.js';

const SHELL_MAJOR = Number.parseInt(Config.PACKAGE_VERSION?.split('.')[0] ?? '0', 10);

const FADE_SHADER_BODY = `
    vec2 uv = cogl_tex_coord_in[0].xy;
    vec4 c = texture2D(cogl_sampler0, uv);
    float s = smoothstep(0.04, 1.0, uv.y);
    float fade = s * s * (1.25 - 0.25 * s);
    cogl_color_out = c * cogl_color_in * fade;
`;

const FADE_SHADER_FULL = `
void main() {
${FADE_SHADER_BODY}
}
`;

let _FadeEffectClass = null;
let _shaderInitFailed = false;

function _getFadeEffectClass() {
    if (_shaderInitFailed)
        return null;
    if (_FadeEffectClass)
        return _FadeEffectClass;

    try {
        // GNOME 51+ (Clutter-51) uses vfunc_get_static_snippet; GNOME 48-50 use vfunc_get_static_shader_source
        if (SHELL_MAJOR >= 51) {
            const snippet = Cogl.Snippet.new(Cogl.SnippetHook.FRAGMENT, null, null);
            snippet.set_replace(FADE_SHADER_BODY);

            _FadeEffectClass = GObject.registerClass(class ShelfReflectionFadeEffect extends Clutter.ShaderEffect {
                vfunc_get_static_snippet() {
                    return snippet;
                }
            });
        } else {
            _FadeEffectClass = GObject.registerClass(class ShelfReflectionFadeEffect extends Clutter.ShaderEffect {
                vfunc_get_static_shader_source() {
                    return FADE_SHADER_FULL;
                }
            });
        }
    } catch {
        _shaderInitFailed = true;
        return null;
    }

    return _FadeEffectClass;
}

function _computeReflectionScale(iconSize, m) {
    const shadowH = 2;
    const lipH = Math.max(8, Math.min(10, Math.round(m.thickness * 0.11)));
    const gapFront = m.btnPad + m.dotLane + m.padCrossEnd - shadowH - lipH;
    const maxRefl = Math.max(0, gapFront - 2);
    return {
        maxRefl,
        scaleY: maxRefl >= 4 ? Math.min(0.32, maxRefl / iconSize) : 0,
    };
}

function _applySliceClips(reflGroup, iconSize) {
    // Non-overlapping horizontal slices in un-flipped source coordinates (bottom edge y = iconSize)
    const cuts = [
        iconSize,
        Math.round(iconSize * 0.68),
        Math.round(iconSize * 0.42),
        Math.round(iconSize * 0.18),
        0,
    ];
    const children = reflGroup.get_children();
    for (let i = 0; i < children.length && i < 4; i++) {
        const yTop = cuts[i + 1];
        const yBot = cuts[i];
        children[i].set_size(iconSize, iconSize);
        children[i].set_clip(0, yTop, iconSize, Math.max(0, yBot - yTop));
    }
}

export function updateShelfReflectionGeometry(reflActor, iconSize, metrics) {
    if (!reflActor || iconSize <= 0)
        return;

    const {scaleY} = _computeReflectionScale(iconSize, metrics);
    reflActor.set_size(iconSize, iconSize);
    reflActor.scale_y = -scaleY;

    if (reflActor._isMultiStrip)
        _applySliceClips(reflActor, iconSize);
}

export function updateShelfReflectionStyle(reflActor, visible, opacityPct) {
    if (!reflActor)
        return;
    reflActor.visible = visible;
    reflActor.opacity = Math.round(Math.max(10, Math.min(80, opacityPct)) * 2.55);
}

/**
 * Creates a mirrored vertical-fade reflection for a 3D glossy shelf icon.
 * Uses a single GPU Clutter.Clone + GLSL fade shader (4x fewer actors than
 * stacked strip clones), automatically falling back to 4 clipped strips if
 * the shader effect is unavailable on the current driver/compositor.
 */
export function createShelfReflection({iconActor, iconSize, metrics, visible, opacityPct}) {
    if (!iconActor || iconSize <= 0)
        return null;

    const {maxRefl} = _computeReflectionScale(iconSize, metrics);
    if (maxRefl < 4)
        return null;

    const reflAlpha = Math.round(Math.max(10, Math.min(80, opacityPct)) * 2.55);
    const EffectClass = _getFadeEffectClass();

    if (EffectClass) {
        try {
            const clone = new Clutter.Clone({
                source: iconActor,
                reactive: false,
                visible,
                opacity: reflAlpha,
                width: iconSize,
                height: iconSize,
                x_align: Clutter.ActorAlign.CENTER,
                y_align: Clutter.ActorAlign.END,
            });
            clone.set_pivot_point(0.5, 1.0);
            clone.translation_y = 1;
            const effect = SHELL_MAJOR >= 51
                ? new EffectClass()
                : new EffectClass({shader_type: 1});
            clone.add_effect_with_name('shelf-reflection-fade', effect);
            updateShelfReflectionGeometry(clone, iconSize, metrics);
            return clone;
        } catch {
            _shaderInitFailed = true;
        }
    }

    // Fallback: 4 stacked non-overlapping GPU clones with stepped alpha decay
    const reflGroup = new St.Widget({
        layout_manager: new Clutter.BinLayout(),
        reactive: false,
        visible,
        opacity: reflAlpha,
        width: iconSize,
        height: iconSize,
        x_align: Clutter.ActorAlign.CENTER,
        y_align: Clutter.ActorAlign.END,
    });
    reflGroup._isMultiStrip = true;
    reflGroup.set_pivot_point(0.5, 1.0);
    reflGroup.translation_y = 1;

    const weights = [255, 140, 64, 24];
    for (const wAlpha of weights) {
        reflGroup.add_child(new Clutter.Clone({
            source: iconActor,
            reactive: false,
            opacity: wAlpha,
            width: iconSize,
            height: iconSize,
        }));
    }
    updateShelfReflectionGeometry(reflGroup, iconSize, metrics);
    return reflGroup;
}
