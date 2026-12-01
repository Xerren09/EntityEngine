import type { ReadonlyVector2D, vector2D } from "../Types/Types.js";

export const RAD: number = Math.PI / 180.0;
export const DEG: number = 180.0 / Math.PI;

export const MAX_RAD: number = Math.PI * 2;

export function degToRad(deg: number): number {
    return deg * RAD;
}

export function radToDeg(rad: number): number {
    return rad * DEG;
}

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
    public static normalise(vector: ReadonlyVector2D): vector2D {
        const magnitude = this.magnitude(vector);
        return {
            x: vector.x / magnitude,
            y: vector.y / magnitude
        };
    }

    /**
     * Adds two vectors.
     * @param v1 
     * @param v2 
     * @returns 
     */
    public static add(v1: ReadonlyVector2D, v2: ReadonlyVector2D): vector2D {
        return {
            x: v1.x + v2.x,
            y: v1.y + v2.y
        }
    }

    public static subtract(v1: ReadonlyVector2D, v2: ReadonlyVector2D): vector2D {
        return {
            x: v1.x - v2.x,
            y: v1.y - v2.y
        }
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
    public static scale(v: ReadonlyVector2D, scalar: number): vector2D {
        return {
            x: v.x * scalar,
            y: v.y * scalar
        }
    }

    /**
     * Clamps a vector's components between the given range
     * @param v 
     * @param min 
     * @param max 
     * @returns 
     */
    public static clamp(v: ReadonlyVector2D, min: ReadonlyVector2D, max: ReadonlyVector2D): vector2D {
        return { x: clamp(v.x, min.x, max.x), y: clamp(v.y, min.y, max.y) };
    }

    /**
     * Reverses a vector.
     * @param v 
     * @returns 
     */
    public static negate(v: ReadonlyVector2D): vector2D {
        return { x: -v.x, y: -v.y };
    }

    /**
     * Reverses a vector in place, modifying the passed object.
     * @param v 
     */
    public static negateInPlace(v: vector2D) {
        v.x = -v.x;
        v.y = -v.y;
    }

    public static fromValues(x: number, y: number): vector2D {
        return {
            x: x,
            y: y
        }
    }

    public static copy(v: ReadonlyVector2D): vector2D {
        return {
            x: v.x,
            y: v.y
        }
    }
}

function clamp(value: number, min: number, max: number) {
    return Math.max(min, Math.min(max, value));
}