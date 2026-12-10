import type { ReadonlyVector2D, vector2D } from "../Types/Types.js";
import { clamp } from "./Common.js";

/**
 * Static class providing vector operatons.
 */
export class Vector2D {
    public static equals(v1: ReadonlyVector2D, v2: ReadonlyVector2D): boolean {
        return (v1.x === v2.x && v1.y === v2.y);
    }

    public static equalf(v1: ReadonlyVector2D, v2: ReadonlyVector2D, tolerance = Number.EPSILON): boolean {
        const x = Math.abs(v1.x - v2.x) <= (Number.MAX_VALUE, tolerance * Math.max(v1.x, v2.x));
        const y = Math.abs(v1.y - v2.y) <= (tolerance * Math.max(v1.y, v2.y));
        return x && y;
    }

    /**
     * Returns the distance between to vectors.
     * @param start 
     * @param end 
     * @returns 
     */
    public static distance(start: ReadonlyVector2D, end: ReadonlyVector2D): number {
        // Do not use Math.hypot, it is extremely slow on chromium
        const x = (start.x - end.x);
        const y = (start.y - end.y);
        return Math.sqrt((x*x) + (y*y));
    }

    public static distanceSquared(start: ReadonlyVector2D, end: ReadonlyVector2D): number {
        const x = (start.x - end.x);
        const y = (start.y - end.y);
        return (x * x) + (y * y);
    }

    /**
     * Retruns the length of the given vector.
     * @param vector 
     * @returns 
     */
    public static magnitude(vector: ReadonlyVector2D): number {
        return Math.sqrt((vector.x * vector.x) + (vector.y * vector.y));
    }

    public static lengthSquared(vector: ReadonlyVector2D): number {
        return (vector.x * vector.x) + (vector.y * vector.y);
    }

    /**
     * Returns the unit vector of the given vector.
     * @param vector 
     * @returns 
     */
    public static normalise(vector: ReadonlyVector2D, out: vector2D = {x:0,y:0}): vector2D {
        const magnitude = this.magnitude(vector);
        out.x = vector.x / magnitude;
        out.y = vector.y / magnitude;
        return out;
    }

    /**
     * Adds two vectors.
     * @param v1 
     * @param v2 
     * @returns 
     */
    public static add(v1: ReadonlyVector2D, v2: ReadonlyVector2D, out: vector2D = {x:0,y:0}): vector2D {
        out.x = v1.x + v2.x;
        out.y = v1.y + v2.y;
        return out;
    }

    public static subtract(v1: ReadonlyVector2D, v2: ReadonlyVector2D, out: vector2D = {x:0,y:0}): vector2D {
        out.x = v1.x - v2.x;
        out.y = v1.y - v2.y;
        return out;
    }

    /**
     * Returns the dot product of two vectors.
     * @param v1 
     * @param v2 
     * @returns 
     */
    public static dot(v1: ReadonlyVector2D, v2: ReadonlyVector2D): number {
        return ((v1.x * v2.x) + (v1.y * v2.y));
    }

    /**
     * Rotates the vector around the point by the given angle.
     * @param v The vector to rotate
     * @param p The origin of rotation
     * @param angle The angle of rotation in radians
     * @returns 
     */
    public static rotate(v: ReadonlyVector2D, p: ReadonlyVector2D, angle: number) {
        const sin = Math.sin(angle);
        const cos = Math.cos(angle);
        return {
            x: cos * (v.x-p.x) - sin * (v.y-p.y) + p.x,
            y: sin * (v.x-p.x) + cos * (v.y-p.y) + p.y
        };
    }

    /**
     * Scales a vector by the given scalar.
     * @param v 
     * @param scalar 
     * @returns 
     */
    public static scale(v: ReadonlyVector2D, scalar: number, out: vector2D = {x:0,y:0}): vector2D {
        out.x = v.x * scalar;
        out.y = v.y * scalar;
        return out;
    }

    /**
     * Clamps a vector's components between the given range
     * @param v 
     * @param min 
     * @param max 
     * @returns 
     */
    public static clamp(v: ReadonlyVector2D, min: ReadonlyVector2D, max: ReadonlyVector2D, out: vector2D = {x:0,y:0}): vector2D {
        out.x = clamp(v.x, min.x, max.x);
        out.y = clamp(v.y, min.y, max.y);
        return out;
    }

    /**
     * Reverses a vector in place, modifying the passed object.
     * @param v 
     */
    public static negate(v: ReadonlyVector2D, out: vector2D = {x:0,y:0}) {
        out.x = -v.x;
        out.y = -v.y;
        return out;
    }

    public static fromValues(x: number, y: number): vector2D {
        return {
            x: x,
            y: y
        }
    }

    public static clone(v: ReadonlyVector2D, out: vector2D = {x:0,y:0}): vector2D {
        out.x = v.x;
        out.y = v.y;
        return out;
    }
}

/**
 * Ensures the passed vector2 array is of the given size. 
 * 
 * If the array is shorter, {0,0} entires will be appended, if longer it will be trimmed to match the size.
 * 
 * If the array is null or undefined, it will be created to the given size and returned.
 * @param out 
 * @param size 
 * @returns The `out` array. If none was provided this will be the new array, if one was passed the reference will be returned.
 */
export function ensureRefVector2ArraySize(size: number, out: vector2D[] = []): vector2D[] {
    const startLength = out.length;
    if (startLength === size) {
        return out;
    }
    out.length = size;
    if (size <= startLength) {
        // Return if we are trimming the array
        return out;
    }
    let i = (startLength <= 0) ? 0 : startLength-1;
    while (i < size) {
        out[i] = { x: 0, y: 0 };
        i++;
    }
    return out;
}

/**
 * Rotates a point V around point P by the given angle in degrees, and writes the result into {@link out}.
 * @param out The `vector2` object to write the results in.
 * @param vx 
 * @param vy 
 * @param px 
 * @param py 
 * @param angle Angle in radians.
 * @returns 
 */
export function rotatePointValues(out: vector2D, vx: number, vy: number, px: number, py: number, angle: number): vector2D {
    // Uses vector components as arguments because point math is often calculated per axis
    // so this makes it easier to not allocate an object just to pass two numbers.
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const x = cos * (vx - px) - sin * (vy - py) + px;
    const y = sin * (vx - px) + cos * (vy - py) + py;
    out.x = x;
    out.y = y;
    return out;
}

/**
 * Rotates a point V around point P with precomputed angular data, and writes the result into {@link out}.
 * @param out The `vector2` object to write the results in.
 * @param vx 
 * @param vy 
 * @param px 
 * @param py 
 * @param sin Precomputed sine of the rotation angle.
 * @param cos Precomputed cosine of the rotation angle.
 * @returns 
 */
export function rotatePoint_PrecompNonAlloc(out: vector2D, vx: number, vy: number, px: number, py: number, sin: number, cos: number): vector2D {
    const x = cos * (vx - px) - sin * (vy - py) + px;
    const y = sin * (vx - px) + cos * (vy - py) + py;
    out.x = x;
    out.y = y;
    return out;
}