import type { AABB, ReadonlyVector2D, vector2D } from "../Types/Types.js";
import { ensureRefVector2ArraySize, Vector2D } from "./Vector2D.js";

/**
 * Checks if two simple plygons whose vertices are declared clockwise intersect. 
 * 
 * ### Example:
 * 
 * Given two polygons ABCD and EFGH:
 * ```
 * A*--------*B
 *  |        |
 *  |        |
 *  |    E*--+--*F
 *  |     |  |  |
 * D*-----+--*C |
 *        |     |
 *       H*-----*G
 * ```
 * Checks if any edges intersect or if any vertex of EFGH is within ABCD.
 */
export function polyIntersect(self: ReadonlyVector2D[], target: ReadonlyVector2D[]) : boolean {
    const selfCount = self.length;
    const targetCount = target.length;
    for (let tv_index = 0; tv_index < targetCount; tv_index++) {
        const c = target[tv_index];
        const d = target[(tv_index + 1) % targetCount];
        let isPointWithinSelf = true;
        let doEdgesIntersect = false;
        for (let sv_index = 0; sv_index < selfCount; sv_index++) {
            const a = self[sv_index];
            const b = self[(sv_index + 1) % selfCount];
            if (isLeftOfLine(a, b, c) == false) {
                isPointWithinSelf = false;
                break;
            }
            //the second part is checked against true because we already check that leftOfLine previously,
            //and this method is only called if it was true.
            if ((isLeftOfLine(a, c, d) !== isLeftOfLine(b, c, d)) && (isLeftOfLine(a, b, d) !== true)) {
                doEdgesIntersect = true;
                break;
            }
        }
        if (isPointWithinSelf || doEdgesIntersect) {
            return true;
        }
    }
    return false;
}

/**
 * Given a line segment V->W and point P, checks if P is to the left side of the line:
 * 
 * ### Example:
 * 
 * ```
 *       *W
 *      /
 *  P* /
 *    /
 *   /
 * V*
 * ```
 * @returns 
 */
export function isLeftOfLine(v: ReadonlyVector2D, w: ReadonlyVector2D, p: ReadonlyVector2D): boolean {
    const first = (w.x - v.x) * (p.y - v.y);
    const second = (w.y - v.y) * (p.x - v.x);
    return (first > second);
}

/**
 * Checks if a line segment AB and CD intersects.
 * ```
 *       *B
 *      /
 * C*--*---*D
 *    /
 *   /
 * A*
 * ```
 */
export function lineIntersect(a: ReadonlyVector2D, b: ReadonlyVector2D, c: ReadonlyVector2D, d: ReadonlyVector2D): boolean {
    return (isLeftOfLine(a, c, d) !== isLeftOfLine(b, c, d)) && (isLeftOfLine(a, b, c) !== isLeftOfLine(a, b, d));
}


/**
 * Checks if a polygon ABCD and a circle E,r intersects.
 * ```
 * A*--------*B
 *  |        |
 *  |        |
 *  |      /-+-\
 *  |     /  |  \
 * D*----+---*C  |
 *        \  E  /
 *         \___/
 * ```
 */
export function circlePolyIntersect(a: ReadonlyVector2D, ar: number, b: ReadonlyVector2D[]): boolean {
    let isInsideRect: boolean = true;
    let isWithinRadius: boolean = false;
    const radius2 = ar * ar;
    for (let index = 0; index < b.length; index++) {
        const current = b[index];
        const next = b[(index + 1) % b.length];
        if (isInsideRect === true && isLeftOfLine(current, next, a) === false) {
            isInsideRect = false;
        }
        const dist2 = distanceToSegmentSquared(current, next, a);
        if (dist2 < radius2) {
            isWithinRadius = true;
            break;
        }
    }
    return (isInsideRect || isWithinRadius);
}

/**
 * Gets the exact distance between the line segment V->W and point P.
 * @param v The start coordinate of the line segment.
 * @param w The end coordinate of the line segment.
 * @param p The point to measure distance from.
 * @returns The distance between P and V->W.
 */
export function distanceToSegment(v: ReadonlyVector2D, w: ReadonlyVector2D, p: ReadonlyVector2D): number {
    return Math.sqrt(distanceToSegmentSquared(v, w, p));
}

/**
 * Gets the distance squared between the line segment V->W and point P.
 * @param v The start coordinate of the line segment.
 * @param w The end coordinate of the line segment.
 * @param p The point to measure distance from.
 * @returns The distance squared between P and V->W.
 */
export function distanceToSegmentSquared(v: ReadonlyVector2D, w: ReadonlyVector2D, p: ReadonlyVector2D): number {
    const lineLengthSquared = Vector2D.distanceSquared(v, w);
    if (lineLengthSquared === 0) {
        return Vector2D.distanceSquared(p, v);
    }
    let dx = (w.x - v.x);
    let dy = (w.y - v.y);
    const t = ((p.x - v.x) * dx + (p.y - v.y) * dy) / lineLengthSquared;
    if (t <= 0) {
        return Vector2D.distanceSquared(p, v);
    }
    else if (t >= 1) {
        return Vector2D.distanceSquared(p, w);
    }
    dx = v.x + t * dx;
    dy = v.y + t * dy;
    dx = p.x - dx;
    dy = p.y - dy;
    return (dx * dx) + (dy * dy);
}

/**
 * Checks if two circles, `a` and `b` overlap.
 * @param a Position of `a` 
 * @param ar Radius of `a`
 * @param b Position of `b`
 * @param br Radius of `b`
 * @returns 
 */
export function circleIntersect(a: ReadonlyVector2D, ar: number, b: ReadonlyVector2D, br: number): boolean {
    const x = (a.x - b.x);
    const y = (a.y - b.y);
    
    const distsqr = (x * x) + (y * y);
    const radsqr = (ar + br) * (ar + br);

    return (distsqr <= radsqr);
}

/**
 * Checks if two AABBs intersect.
 * @param a 
 * @param b 
 * @returns `false` if the two AABBs don't intersect, `true` if they are.
 */
export function AABBIntersect(a: AABB, b: AABB) {
    const aw = a[1].x;
    const ah = a[1].y;
    const ax = a[0].x;
    const ay = a[0].y;

    const bx = b[0].x;
    const by = b[0].y;
    const bw = b[1].x;
    const bh = b[1].y;

    const aminx = ax - aw;
    const amaxx = ax + aw;
    const aminy = ay - ah;
    const amaxy = ay + ah;

    const bminx = bx - bw;
    const bmaxx = bx + bw;
    const bminy = by - bh;
    const bmaxy = by + bh;

    const collision = (
        aminx < bmaxx &&
        amaxx > bminx &&
        aminy < bmaxy &&
        amaxy > bminy
    );

    return collision;
}
