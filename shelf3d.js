import Cairo from 'cairo';

function drawRoundedBottomRect(cr, x, y, w, h, r) {
    const crR = Math.min(r, w / 2, h / 2);
    cr.newPath();
    cr.moveTo(x, y);
    cr.lineTo(x + w, y);
    cr.lineTo(x + w, y + h - crR);
    cr.arc(x + w - crR, y + h - crR, crR, 0, Math.PI / 2);
    cr.lineTo(x + crR, y + h);
    cr.arc(x + crR, y + h - crR, crR, Math.PI / 2, Math.PI);
    cr.closePath();
}

function getActorCenterRelativeTo(actor, rootActor) {
    if (!actor || !rootActor || !actor.visible)
        return null;

    let x = 0;
    let y = 0;
    let node = actor;
    while (node && node !== rootActor) {
        const box = node.get_allocation_box();
        x += box.x1;
        y += box.y1;
        node = node.get_parent();
    }
    if (node !== rootActor)
        return null;

    const box = actor.get_allocation_box();
    const w = box.x2 - box.x1;
    const h = box.y2 - box.y1;
    if (w <= 0 || h <= 0)
        return null;

    return {cx: x + w / 2, cy: y + h / 2, w, h};
}

function drawBottomShelf3D(cr, w, h, alpha, scale, ctx) {
    const {isDark, extendPanel, rootActor, appItems, extraButtons, separator} = ctx;
    const shadowH = Math.max(2, Math.round(3 * scale));
    const lipH = Math.max(Math.round(7 * scale), Math.min(Math.round(9 * scale), Math.round(h * 0.11)));
    const bottomY = h - shadowH;
    const frontY = bottomY - lipH;
    // Match original Leopard: rear edge cuts across the lower ~35% of the icons
    const shelfTop = Math.round(h * 0.46);
    const deckH = frontY - shelfTop;
    // Sleek ~61° Leopard bevel angle from horizontal (~29° off vertical)
    const inset = extendPanel ? 0 : Math.min(Math.round(deckH * 0.56), Math.round(w * 0.05));
    const cornerR = extendPanel ? 0 : Math.max(1.5, Math.round(2.5 * scale));

    const shadowGrad = new Cairo.LinearGradient(0, bottomY, 0, h);
    shadowGrad.addColorStopRGBA(0, 0, 0, 0, (isDark ? 0.66 : 0.46) * alpha);
    shadowGrad.addColorStopRGBA(0.55, 0, 0, 0, (isDark ? 0.28 : 0.18) * alpha);
    shadowGrad.addColorStopRGBA(1, 0, 0, 0, 0);
    cr.setSource(shadowGrad);
    cr.rectangle(0, bottomY, w, shadowH);
    cr.fill();

    cr.save();
    cr.newPath();
    cr.moveTo(inset, shelfTop);
    cr.lineTo(w - inset, shelfTop);
    cr.lineTo(w - 1, frontY);
    cr.lineTo(1, frontY);
    cr.closePath();
    cr.clipPreserve();

    const glassGrad = new Cairo.LinearGradient(0, shelfTop, 0, frontY);
    if (isDark) {
        glassGrad.addColorStopRGBA(0.00, 0.30, 0.33, 0.39, 0.74 * alpha);
        glassGrad.addColorStopRGBA(0.28, 0.22, 0.25, 0.30, 0.80 * alpha);
        glassGrad.addColorStopRGBA(0.60, 0.16, 0.19, 0.24, 0.85 * alpha);
        glassGrad.addColorStopRGBA(0.88, 0.24, 0.28, 0.35, 0.88 * alpha);
        glassGrad.addColorStopRGBA(1.00, 0.35, 0.40, 0.49, 0.90 * alpha);
    } else {
        glassGrad.addColorStopRGBA(0.00, 0.95, 0.96, 0.99, 0.62 * alpha);
        glassGrad.addColorStopRGBA(0.28, 0.78, 0.81, 0.86, 0.56 * alpha);
        glassGrad.addColorStopRGBA(0.60, 0.67, 0.71, 0.77, 0.62 * alpha);
        glassGrad.addColorStopRGBA(0.88, 0.86, 0.89, 0.93, 0.72 * alpha);
        glassGrad.addColorStopRGBA(1.00, 0.97, 0.98, 1.00, 0.80 * alpha);
    }
    cr.setSource(glassGrad);
    cr.fill();

    const horizonGrad = new Cairo.LinearGradient(0, shelfTop, 0, shelfTop + deckH * 0.56);
    if (isDark) {
        horizonGrad.addColorStopRGBA(0.0, 0.76, 0.83, 0.96, 0.15 * alpha);
        horizonGrad.addColorStopRGBA(0.5, 0.76, 0.83, 0.96, 0.05 * alpha);
        horizonGrad.addColorStopRGBA(1.0, 0.76, 0.83, 0.96, 0.0);
    } else {
        horizonGrad.addColorStopRGBA(0.0, 1.0, 1.0, 1.0, 0.34 * alpha);
        horizonGrad.addColorStopRGBA(0.5, 1.0, 1.0, 1.0, 0.12 * alpha);
        horizonGrad.addColorStopRGBA(1.0, 1.0, 1.0, 1.0, 0.0);
    }
    cr.setSource(horizonGrad);
    cr.rectangle(0, shelfTop, w, deckH * 0.56);
    cr.fill();

    const sheenGrad = new Cairo.LinearGradient(0, 0, w, 0);
    const sheenPeak = isDark ? 0.08 : 0.16;
    sheenGrad.addColorStopRGBA(0.00, 0.94, 0.96, 1.0, 0.0);
    sheenGrad.addColorStopRGBA(0.28, 0.94, 0.96, 1.0, sheenPeak * 0.45 * alpha);
    sheenGrad.addColorStopRGBA(0.50, 0.94, 0.96, 1.0, sheenPeak * alpha);
    sheenGrad.addColorStopRGBA(0.72, 0.94, 0.96, 1.0, sheenPeak * 0.45 * alpha);
    sheenGrad.addColorStopRGBA(1.00, 0.94, 0.96, 1.0, 0.0);
    cr.setSource(sheenGrad);
    cr.rectangle(0, shelfTop, w, deckH);
    cr.fill();

    const contactY = shelfTop + deckH * 0.72;
    const contactStrength = (isDark ? 0.52 : 0.30) * alpha;
    const drawContactShadow = actor => {
        const info = getActorCenterRelativeTo(actor, rootActor);
        if (!info)
            return null;
        const rx = Math.max(9 * scale, info.w * 0.44);
        const ry = Math.max(3.5 * scale, deckH * 0.20);
        cr.save();
        cr.translate(info.cx, contactY);
        cr.scale(rx, ry);
        const rg = new Cairo.RadialGradient(0, 0, 0.05, 0, 0, 1.0);
        rg.addColorStopRGBA(0, 0, 0, 0, contactStrength);
        rg.addColorStopRGBA(0.55, 0, 0, 0, contactStrength * 0.48);
        rg.addColorStopRGBA(1, 0, 0, 0, 0);
        cr.setSource(rg);
        cr.arc(0, 0, 1.0, 0, Math.PI * 2);
        cr.fill();
        cr.restore();
        return info;
    };

    for (const item of appItems) {
        const info = drawContactShadow(item.button);
        if (info && item.dotsBox && item.dotsBox.get_n_children() > 0) {
            const isFocused = item.button.has_style_class_name('gd-focused');
            const fx = Math.max(8 * scale, info.w * (isFocused ? 0.32 : 0.24));
            const fy = Math.max(2.5 * scale, deckH * 0.16);
            const flareAlpha = (isFocused ? 0.34 : 0.20) * alpha;
            const flareColor = isDark ? [0.76, 0.88, 1.0] : [1.0, 1.0, 1.0];
            cr.save();
            cr.translate(info.cx, frontY - fy * 0.35);
            cr.scale(fx, fy);
            const fg = new Cairo.RadialGradient(0, 0, 0.05, 0, 0, 1.0);
            fg.addColorStopRGBA(0, flareColor[0], flareColor[1], flareColor[2], flareAlpha);
            fg.addColorStopRGBA(1, flareColor[0], flareColor[1], flareColor[2], 0);
            cr.setSource(fg);
            cr.arc(0, 0, 1.0, 0, Math.PI * 2);
            cr.fill();
            cr.restore();
        }
    }
    for (const actor of extraButtons)
        drawContactShadow(actor);

    if (separator && separator.visible) {
        const sepInfo = getActorCenterRelativeTo(separator, rootActor);
        if (sepInfo) {
            const rungs = 5;
            for (let i = 0; i < rungs; i++) {
                const t = (i + 0.45) / rungs;
                const tp = Math.pow(t, 1.15);
                const ry = shelfTop + deckH * (0.14 + tp * 0.74);
                const rw = (4.5 + tp * 7.0) * scale;
                const rh = Math.max(1.2 * scale, (1.4 + tp * 1.4) * scale);
                const rungAlpha = (0.34 + tp * 0.36) * alpha;

                if (isDark)
                    cr.setSourceRGBA(0.84, 0.90, 0.98, rungAlpha);
                else
                    cr.setSourceRGBA(1.0, 1.0, 1.0, Math.min(0.88, rungAlpha * 1.25));

                cr.rectangle(sepInfo.cx - rw / 2, ry - rh / 2, rw, rh);
                cr.fill();
            }
        }
    }

    cr.restore();

    cr.setLineWidth(Math.max(1, scale));
    cr.newPath();
    cr.moveTo(inset - 0.5, shelfTop);
    cr.lineTo(w - inset + 0.5, shelfTop);
    cr.lineTo(w - 0.5, frontY);
    cr.lineTo(0.5, frontY);
    cr.closePath();
    if (isDark)
        cr.setSourceRGBA(0.0, 0.0, 0.0, 0.46 * alpha);
    else
        cr.setSourceRGBA(0.18, 0.22, 0.28, 0.34 * alpha);
    cr.stroke();

    cr.setLineWidth(Math.max(1, scale));
    cr.newPath();
    cr.moveTo(inset + 0.5, shelfTop + 1);
    cr.lineTo(w - inset - 0.5, shelfTop + 1);
    cr.lineTo(w - 1.5, frontY - 0.5);
    cr.lineTo(1.5, frontY - 0.5);
    cr.closePath();
    if (isDark)
        cr.setSourceRGBA(0.80, 0.88, 0.98, 0.30 * alpha);
    else
        cr.setSourceRGBA(1.0, 1.0, 1.0, 0.64 * alpha);
    cr.stroke();

    const lipGrad = new Cairo.LinearGradient(0, frontY, 0, bottomY);
    if (isDark) {
        lipGrad.addColorStopRGBA(0.00, 0.40, 0.45, 0.54, 0.82 * alpha);
        lipGrad.addColorStopRGBA(0.24, 0.18, 0.20, 0.25, 0.90 * alpha);
        lipGrad.addColorStopRGBA(0.78, 0.08, 0.09, 0.12, 0.95 * alpha);
        lipGrad.addColorStopRGBA(1.00, 0.03, 0.04, 0.06, 0.98 * alpha);
    } else {
        lipGrad.addColorStopRGBA(0.00, 0.99, 0.99, 1.00, 0.86 * alpha);
        lipGrad.addColorStopRGBA(0.26, 0.72, 0.76, 0.81, 0.78 * alpha);
        lipGrad.addColorStopRGBA(0.78, 0.40, 0.43, 0.49, 0.80 * alpha);
        lipGrad.addColorStopRGBA(1.00, 0.24, 0.27, 0.32, 0.84 * alpha);
    }

    drawRoundedBottomRect(cr, 1, frontY, w - 2, bottomY - frontY, cornerR);
    cr.setSource(lipGrad);
    cr.fill();

    cr.setLineWidth(Math.max(1, scale * 0.9));
    if (isDark)
        cr.setSourceRGBA(0.80, 0.88, 1.0, 0.44 * alpha);
    else
        cr.setSourceRGBA(1.0, 1.0, 1.0, 0.78 * alpha);
    cr.moveTo(1, frontY + 0.5);
    cr.lineTo(w - 1, frontY + 0.5);
    cr.stroke();

    cr.setLineWidth(Math.max(1, scale * 0.7));
    if (isDark)
        cr.setSourceRGBA(0.0, 0.0, 0.0, 0.48 * alpha);
    else
        cr.setSourceRGBA(0.18, 0.21, 0.26, 0.32 * alpha);
    cr.moveTo(1 + cornerR, bottomY - 0.5);
    cr.lineTo(w - 1 - cornerR, bottomY - 0.5);
    cr.stroke();
}

function drawSideShelf3D(cr, w, h, alpha, scale, isLeft, ctx) {
    const {isDark, extendPanel} = ctx;
    const shadowW = Math.max(2, Math.round(3 * scale));
    const lipW = Math.max(Math.round(7 * scale), Math.min(Math.round(9 * scale), Math.round(w * 0.11)));

    const outerX = isLeft ? shadowW : w - shadowW;
    const innerFrontX = isLeft ? outerX + lipW : outerX - lipW;
    const backX = isLeft ? Math.round(w * 0.54) : Math.round(w * 0.46);
    const deckW = Math.abs(backX - innerFrontX);
    const inset = extendPanel ? 0 : Math.min(Math.round(deckW * 0.56), Math.round(h * 0.05));

    const shadowGrad = isLeft
        ? new Cairo.LinearGradient(outerX, 0, 0, 0)
        : new Cairo.LinearGradient(outerX, 0, w, 0);
    shadowGrad.addColorStopRGBA(0, 0, 0, 0, (isDark ? 0.66 : 0.46) * alpha);
    shadowGrad.addColorStopRGBA(0.55, 0, 0, 0, (isDark ? 0.28 : 0.18) * alpha);
    shadowGrad.addColorStopRGBA(1, 0, 0, 0, 0);
    cr.setSource(shadowGrad);
    cr.rectangle(isLeft ? 0 : outerX, 0, shadowW, h);
    cr.fill();

    cr.newPath();
    cr.moveTo(backX, inset);
    cr.lineTo(backX, h - inset);
    cr.lineTo(innerFrontX, h - 1);
    cr.lineTo(innerFrontX, 1);
    cr.closePath();

    const glassGrad = new Cairo.LinearGradient(backX, 0, innerFrontX, 0);
    if (isDark) {
        glassGrad.addColorStopRGBA(0.00, 0.30, 0.33, 0.39, 0.74 * alpha);
        glassGrad.addColorStopRGBA(0.45, 0.16, 0.19, 0.24, 0.84 * alpha);
        glassGrad.addColorStopRGBA(1.00, 0.34, 0.39, 0.48, 0.90 * alpha);
    } else {
        glassGrad.addColorStopRGBA(0.00, 0.95, 0.96, 0.99, 0.62 * alpha);
        glassGrad.addColorStopRGBA(0.45, 0.70, 0.74, 0.80, 0.60 * alpha);
        glassGrad.addColorStopRGBA(1.00, 0.97, 0.98, 1.00, 0.80 * alpha);
    }
    cr.setSource(glassGrad);
    cr.fillPreserve();

    const sheenGrad = new Cairo.LinearGradient(0, 0, 0, h);
    const sheenPeak = isDark ? 0.08 : 0.16;
    sheenGrad.addColorStopRGBA(0.00, 0.94, 0.96, 1.0, 0.0);
    sheenGrad.addColorStopRGBA(0.28, 0.94, 0.96, 1.0, sheenPeak * 0.45 * alpha);
    sheenGrad.addColorStopRGBA(0.50, 0.94, 0.96, 1.0, sheenPeak * alpha);
    sheenGrad.addColorStopRGBA(0.72, 0.94, 0.96, 1.0, sheenPeak * 0.45 * alpha);
    sheenGrad.addColorStopRGBA(1.00, 0.94, 0.96, 1.0, 0.0);
    cr.setSource(sheenGrad);
    cr.fillPreserve();

    cr.setLineWidth(Math.max(1, scale));
    if (isDark)
        cr.setSourceRGBA(0.0, 0.0, 0.0, 0.44 * alpha);
    else
        cr.setSourceRGBA(0.18, 0.22, 0.28, 0.34 * alpha);
    cr.stroke();

    const rimOffset = isLeft ? -1 : 1;
    cr.newPath();
    cr.moveTo(backX + rimOffset, inset + 0.5);
    cr.lineTo(backX + rimOffset, h - inset - 0.5);
    cr.lineTo(innerFrontX - rimOffset, h - 1.5);
    cr.lineTo(innerFrontX - rimOffset, 1.5);
    cr.closePath();
    if (isDark)
        cr.setSourceRGBA(0.80, 0.88, 0.98, 0.30 * alpha);
    else
        cr.setSourceRGBA(1.0, 1.0, 1.0, 0.64 * alpha);
    cr.stroke();

    const lipX0 = isLeft ? outerX : innerFrontX;
    const lipGrad = new Cairo.LinearGradient(lipX0, 0, lipX0 + lipW, 0);
    if (isDark) {
        if (isLeft) {
            lipGrad.addColorStopRGBA(0.0, 0.03, 0.04, 0.06, 0.98 * alpha);
            lipGrad.addColorStopRGBA(0.72, 0.18, 0.20, 0.25, 0.90 * alpha);
            lipGrad.addColorStopRGBA(1.0, 0.40, 0.45, 0.54, 0.82 * alpha);
        } else {
            lipGrad.addColorStopRGBA(0.0, 0.40, 0.45, 0.54, 0.82 * alpha);
            lipGrad.addColorStopRGBA(0.28, 0.18, 0.20, 0.25, 0.90 * alpha);
            lipGrad.addColorStopRGBA(1.0, 0.03, 0.04, 0.06, 0.98 * alpha);
        }
    } else if (isLeft) {
        lipGrad.addColorStopRGBA(0.0, 0.24, 0.27, 0.32, 0.84 * alpha);
        lipGrad.addColorStopRGBA(0.72, 0.72, 0.76, 0.81, 0.78 * alpha);
        lipGrad.addColorStopRGBA(1.0, 0.99, 0.99, 1.00, 0.86 * alpha);
    } else {
        lipGrad.addColorStopRGBA(0.0, 0.99, 0.99, 1.00, 0.86 * alpha);
        lipGrad.addColorStopRGBA(0.28, 0.72, 0.76, 0.81, 0.78 * alpha);
        lipGrad.addColorStopRGBA(1.0, 0.24, 0.27, 0.32, 0.84 * alpha);
    }

    cr.setSource(lipGrad);
    cr.rectangle(lipX0, 1, lipW, h - 2);
    cr.fill();

    cr.setLineWidth(Math.max(1, scale * 0.9));
    if (isDark)
        cr.setSourceRGBA(0.80, 0.88, 1.0, 0.44 * alpha);
    else
        cr.setSourceRGBA(1.0, 1.0, 1.0, 0.78 * alpha);
    const creaseX = isLeft ? innerFrontX - 0.5 : innerFrontX + 0.5;
    cr.moveTo(creaseX, 1);
    cr.lineTo(creaseX, h - 1);
    cr.stroke();
}

/**
 * Draws the Leopard-inspired 3D perspective glass shelf on a Cairo context.
 */
export function drawShelf3D(cr, w, h, alpha, scale, ctx) {
    if (ctx.position === 'bottom')
        drawBottomShelf3D(cr, w, h, alpha, scale, ctx);
    else
        drawSideShelf3D(cr, w, h, alpha, scale, ctx.position === 'left', ctx);
}

