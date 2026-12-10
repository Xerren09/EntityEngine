import { degToRad, MAX_RAD, radToDeg } from "./Common.js";
import type { ReadonlyVector2D, vector2D } from "../Types/Types.js";
import { ensureRefVector2ArraySize } from "./Vector2D.js";

const IDENTITY_MATRIX: Float32Array = new Float32Array([
    1, 0, 0,
    0, 1, 0,
    0, 0, 1,
]);

const SIN_IDX = 3;
const SIN_NEG_IDX = 1;
const COS_IDX = 0;
const TX_IDX = 6;
const TY_IDX = 7;

/**
 * A 2D transformation matrix.
 * 
 * Use the `matrix` property to access the internal `Float32Array` matrix.
 * The array represents a 3x3 matrix as
 * ```
 * 1, 0, 0,      a, b, 0,
 * 0, 1, 0,  =>  c, d, 0,
 * 0, 0, 1       tx,ty,1
 * ```
 * 
 * Operations ignore the last column (indices 2, 5, 8), so in essence it is
 * ```
 * 1, 0,      a, b,
 * 0, 1,  =>  c, d,
 * 0, 0       tx,ty,
 * ```
 * 
 * Use the static constants (for example {@link Transform2D.SIN_IDX}) to access
 * components of the matrix easier.
 * 
 * #### Scale:
 * 
 * m[0] and m[4]
 * 
 * #### Translation:
 * 
 * m[6] and m[7]
 * 
 * #### Rotation:
 * 
 * m[0], m[1]
 * 
 * m[3], m[4]
 * 
 * sin: m[4]
 * 
 * cos: m[0]
 */
export class Transform2D implements Iterable<number> {
    private _matrix: Float32Array;
    // Cached for faster access
    private _rotation: number = 0;
    // Cache for values. Used to determine if _rotation is stale
    private _rcheck: vector2D = { x: 1, y: 0 };

    public static readonly SIN_IDX = SIN_IDX;
    public static readonly SIN_NEG_IDX = SIN_NEG_IDX;
    public static readonly COS_IDX = COS_IDX;
    public static readonly TX_IDX = TX_IDX;
    public static readonly TY_IDX = TY_IDX;

    /**
     * The transform's origin.
     * 
     * *Creates a new vector2.*
     */
    public get position(): vector2D {
        return { x: this._matrix[TX_IDX], y: this._matrix[TY_IDX] };
    }

    public set position(value: vector2D) {
        this.setTranslation(value.x, value.y);
    }

    /**
     * The x coordinate of the transform's origin.
     */
    public get x(): number {
        return this._matrix[TX_IDX];
    }

    public set x(value: number) {
        this._matrix[TX_IDX] = value;
    }

    /**
     * The y coordinate of the transform's origin.
     */
    public get y(): number {
        return this._matrix[TY_IDX];
    }

    public set y(value: number) {
        this._matrix[TY_IDX] = value;
    }

    /**
     * Rotation in radians.
     */
    public get rotation(): number {
        if (this._isCacheValid() == false) {
            this._caclRot();
        }
        return this._rotation;
    }

    public set rotation(value: number) {
        this.setRotation(value);
    }

    /**
     * Rotation in degrees.
     */
    public get rotationDeg(): number {
        return radToDeg(this.rotation);
    }

    public set rotationDeg(value: number) {
        this.setRotationDeg(value);
    }

    /**
     * The sine of the current rotation.
     */
    public get sin(): number {
        return this._matrix[SIN_IDX];
    }

    /**
     * The cosine of the current rotation.
     */
    public get cos(): number {
        return this._matrix[COS_IDX];
    }

    /**
     * The 3x3 transformation matrix as a `Float32Array`.
     * 
     * ```
     * 1, 0, 0,      a, b, 0,
     * 0, 1, 0,  =>  c, d, 0,
     * 0, 0, 1       tx,ty,1
     * ```
     */
    public get matrix(): Float32Array {
        return this._matrix;
    }

    /**
     * Creates a new `Transform2D` from the given array. Must have exactly 9 elements.
     * @param arr 
     */
    constructor(arr: Float32Array)
    /**
     * Creates a new `Transform2D` with the given parameters. If none are given, defaults to a new identity matrix.
     * @param translation 
     * @param rotation 
     * @param scale 
     */
    constructor(translation?: ReadonlyVector2D, rotation?: number, scale?: ReadonlyVector2D)
    constructor(translation?: ReadonlyVector2D | Float32Array, rotation?: number, scale?: ReadonlyVector2D) {
        if (translation instanceof Float32Array) {
            if (translation.length !== 9) {
                throw new Error(`Constructor array must have exactly 9 elements.`);
            }
            this._matrix = new Float32Array(translation);
            return;
        }
        else {
            this._matrix = new Float32Array(IDENTITY_MATRIX);
        }
        if (translation !== undefined) {
            this.setTranslation(translation);
        }
        if (rotation !== undefined) {
            this.setRotation(rotation);
        }
        if (scale !== undefined) {
            this.scale(scale);
        }
    }

    /**
     * Resets the transform to the identity matrix.
     */
    public identity(): Transform2D {
        this._matrix.set(IDENTITY_MATRIX);
        this._rotation = 0;
        this._rcheck.x = 1;
        this._rcheck.y = 0;
        return this;
    }

    /**
     * Applies the transform to the vector `v`, and writes the result into `out`.
     * 
     * Rotation is applied clockwise.
     * @param v 
     * @param out 
     * @returns 
     */
    public multiplyPoint(v: ReadonlyVector2D, out: vector2D): vector2D {
        return this.multiplyPointValues(v.x, v.y, out);
    }

    /**
     * Applies the transform to the given array of points, and writes the results into `out`.
     * @param points 
     * @param out 
     * @returns 
     */
    public multiplyPoints(points: ReadonlyVector2D[], out: vector2D[]): vector2D[] {
        const len = points.length;
        ensureRefVector2ArraySize(len, out);
        const cos = this._matrix[COS_IDX];
        const cos2 = this._matrix[4];
        const sin = this._matrix[SIN_IDX];
        const sin_neg = this._matrix[SIN_NEG_IDX];
        const tx = this._matrix[TX_IDX];
        const ty = this._matrix[TY_IDX];
        for (let index = 0; index < len; index++) {
            const point = points[index];
            const outPoint = out[index];
            const x = point.x;
            const y = point.y;
            outPoint.x = (x * cos + y * sin_neg) + tx;
            outPoint.y = (x * sin + y * cos2) + ty;
        }
        return out;
    }

    /**
     * Applies the transform to the given point, and writes the result into `out`.
     * 
     * Rotation is applied clockwise.
     * @param x X coordinate of the point.
     * @param y Y coordinate of the point.
     * @param out 
     * @returns 
     */
    public multiplyPointValues(x: number, y: number, out: vector2D): vector2D {
        out.x = (x * this._matrix[COS_IDX] + y * this._matrix[SIN_NEG_IDX]) + this._matrix[TX_IDX];
        out.y = (x * this._matrix[SIN_IDX] + y * this._matrix[4]) + this._matrix[TY_IDX];
        return out;
    }

    /**
     * Multiplies the transform `t` with this transform and applies the result to `out`.
     * @param t 
     * @param out 
     * @returns 
     */
    public multiplyTransform(t: Transform2D, out: Transform2D): Transform2D {
        multiply(this._matrix, t._matrix, out._matrix);
        out._caclRot();
        return out;
    }

    /**
     * Calculates this transform's inverse and writes the result into `out`.
     * @param out 
     * @returns `out`, or if the transform can not be inverted, `null`.
     */
    public affineInverse(out: Transform2D): Transform2D | null {
        const det = this.getDeterminant();
        if (det === 0) {
            return null;
        }
        const idet = 1.0 / det;
        const m0 = this._matrix[0];
        const m1 = this._matrix[1];
        //const m2 = this._matrix[2];
        const m3 = this._matrix[3];
        const m4 = this._matrix[4];
        //const m5 = this._matrix[5];
        const m6 = this._matrix[6];
        const m7 = this._matrix[7];
        //const m8 = this._matrix[8];
        const om = out._matrix;
        om[0] = m4 * idet;
        om[1] = -m1 * idet;
        om[3] = -m3 * idet;
        om[4] = m0 * idet;
        om[6] = (m3 * m7 - m4 * m6) * idet;
        om[7] = (m1 * m6 - m0 * m7) * idet;
        return out;
    }

    /**
     * Inverts this transform in place.
     * 
     * If the transform can't be inverted, it will stay unchanged.
     * @returns 
     */
    public affineInvert(): Transform2D {
        return this.affineInverse(this) || this;
    }

    /**
     * Calculates the transform's determinant.
     * @returns 
     */
    public getDeterminant(): number {
        return this._matrix[0] * this._matrix[4] - this._matrix[1] * this._matrix[3];
    }

    /**
     * Sets this transform to the given values.
     * @param values 
     */
    public set(values: Float32Array | number[]): Transform2D {
        this._matrix.set(values);
        return this;
    }

    /**
     * Sets the rotation in radians.
     * @param angle 
     */
    public setRotation(angle: number): Transform2D {
        angle = angle % MAX_RAD;
        const m0 = this._matrix[COS_IDX];
        const m1 = this._matrix[SIN_NEG_IDX];
        const m3 = this._matrix[SIN_IDX];
        const m4 = this._matrix[4];
        const sx = Math.sqrt((m0 * m0) + (m1 * m1));
        const sy = Math.sqrt((m3 * m3) + (m4 * m4));
        const sin = Math.sin(angle);
        const cos = Math.cos(angle);
        this._matrix[COS_IDX] = cos;
        this._matrix[SIN_NEG_IDX] = (-sin);
        this._matrix[SIN_IDX] = sin;
        this._matrix[4] = cos;
        return this.scaleBasis(sx, sy);
    }

    /**
     * Sets the rotation in degrees.
     * @param angle 
     */
    public setRotationDeg(angle: number): Transform2D {
        return this.setRotation(degToRad(angle % 360));
    }

    /**
     * Rotates the transform by the given angle in radians.
     * @param angle 
     * @returns 
     */
    public rotate(angle: number): Transform2D {
        angle = this.rotation + angle;
        return this.setRotation(angle);
    }

    /**
     * Rotates the transform by the given angle in degrees.
     * @param angle 
     * @returns 
     */
    public rotateDeg(angle: number): Transform2D {
        return this.rotate(degToRad(angle % 360));
    }

    /**
     * Sets the transform's scale to the given vector.
     * @param v 
     */
    public setScale(v: ReadonlyVector2D): Transform2D
    /**
     * Sets the transform's scale to the given values.
     * @param sx 
     * @param sy 
     */
    public setScale(sx: number, sy: number): Transform2D;
    public setScale(x: ReadonlyVector2D | number, y?: number): Transform2D {
        if (typeof x === "object") {
            y = x.y;
            x = x.x;
        }
        else {
            y ??= this._matrix[TY_IDX];
        }
        let m0 = this._matrix[COS_IDX];
        let m1 = this._matrix[SIN_NEG_IDX];
        let m3 = this._matrix[SIN_IDX];
        let m4 = this._matrix[4];
        const l1 = Math.sqrt((m0 * m0) + (m1 * m1));
        const l2 = Math.sqrt((m3 * m3) + (m4 * m4));
        m0 = m0 / l1;
        m1 = m1 / l1;
        m3 = m3 / l2;
        m4 = m4 / l2;
        this._matrix[COS_IDX] = m0 * x;
        this._matrix[SIN_NEG_IDX] = m1 * x;
        this._matrix[SIN_IDX] = m3 * y;
        this._matrix[4] = m4 * y;
        this._caclRot();
        return this;
    }

    /**
     * Scales the transform's basis by the given vector.
     * @param value 
     */
    public scaleBasis(v: ReadonlyVector2D): Transform2D;
    /**
     * Scales the transform's basis by the given values.
     * @param sx 
     * @param sy 
     */
    public scaleBasis(sx: number, sy: number): Transform2D;
    public scaleBasis(x: ReadonlyVector2D | number, y?: number): Transform2D {
        if (typeof x === "object") {
            y = x.y;
            x = x.x;
        }
        else {
            y ??= this._matrix[TY_IDX];
        }
        this._matrix[COS_IDX] *= x;
        this._matrix[SIN_NEG_IDX] *= x;
        this._matrix[SIN_IDX] *= y;
        this._matrix[4] *= y;
        this._caclRot();
        return this;
    }

    /**
     * Scales the transform by the given vector.
     * @param value 
     */
    public scale(v: ReadonlyVector2D): Transform2D;
    /**
     * Scales the transform by the given values.
     * @param sx 
     * @param sy 
     */
    public scale(sx: number, sy: number): Transform2D;
    public scale(x: ReadonlyVector2D | number, y?: number): Transform2D {
        if (typeof x === "object") {
            y = x.y;
            x = x.x;
        }
        else {
            y ??= this._matrix[TY_IDX];
        }
        this._matrix[COS_IDX] *= x;
        this._matrix[SIN_NEG_IDX] *= x;
        this._matrix[SIN_IDX] *= y;
        this._matrix[4] *= y;
        this._matrix[TX_IDX] *= x;
        this._matrix[TY_IDX] *= y;
        this._caclRot();
        return this;
    }

    /**
     * Calculates the transform's scale.
     * @param out The vector to write the result into. If not given, a new object will be created.
     * @returns 
     */
    public getScale(out?: vector2D): vector2D {
        const m0 = this._matrix[COS_IDX];
        const m1 = this._matrix[SIN_NEG_IDX];
        const m3 = this._matrix[SIN_IDX];
        const m4 = this._matrix[4];
        const sx = Math.sqrt((m0 * m0) + (m1 * m1));
        const sy = Math.sqrt((m3 * m3) + (m4 * m4));
        if (out) {
            out.x = sx;
            out.y = sy;
            return out;
        }
        return { x: sx, y: sy };
    }

    /**
     * Sets the translation to the given vector.
     * @param v 
     */
    public setTranslation(v: ReadonlyVector2D): Transform2D;
    /**
     * Sets the translation to the given values.
     * @param x 
     * @param y 
     */
    public setTranslation(x: number, y: number): Transform2D;
    public setTranslation(x: ReadonlyVector2D | number, y?: number): Transform2D {
        if (typeof x === "object") {
            this._matrix[TX_IDX] = x.x;
            this._matrix[TY_IDX] = x.y;
        }
        else {
            this._matrix[TX_IDX] = x;
            this._matrix[TY_IDX] = y ?? this._matrix[TY_IDX];
        }
        return this;
    }

    /**
     * Translates the transform by the given vector.
     * @param v 
     */
    public translate(v: ReadonlyVector2D): Transform2D;
    /**
     * Translates the transform by the given values.
     * @param x 
     * @param y 
     */
    public translate(x: number, y: number): Transform2D;
    public translate(x: ReadonlyVector2D | number, y?: number): Transform2D {
        if (typeof x === "object") {
            this._matrix[TX_IDX] += x.x;
            this._matrix[TY_IDX] += x.y;
        }
        else {
            this._matrix[TX_IDX] += x;
            this._matrix[TY_IDX] += y ?? this._matrix[TY_IDX];
        }
        return this;
    }

    /**
     * Checks if the given transform is equal to this.
     * @param t 
     * @returns 
     */
    public equals(t: Transform2D): boolean {
        return this.equalsArray(t._matrix);
    }

    /**
     * Checks if the given transform array is equal to this.
     * @param m 
     * @returns 
     */
    public equalsArray(m: Float32Array | ReadonlyArray<number>): boolean {
        if (m === this._matrix) {
            return true;
        }
        return (
            this._matrix[0] === m[0] &&
            this._matrix[1] === m[1] &&
            //this._matrix[2] === m[2] &&
            this._matrix[3] === m[3] &&
            this._matrix[4] === m[4] &&
            //this._matrix[5] === m[5] &&
            this._matrix[6] === m[6] &&
            this._matrix[7] === m[7]
            //&& this._matrix[8] === m[8]
        );
    }

    /**
     * Recalculates the current rotation angle in radians from the transform matrix.
     */
    private _caclRot() {
        const m0 = this._matrix[COS_IDX];
        const m3 = this._matrix[SIN_IDX];
        const rot = Math.atan2(m3, m0);
        this._rcheck.x = m0;
        this._rcheck.y = m3;
        this._rotation = rot;
    }

    /**
     * Checks if the rotation cache is valid or not. Used to detect changes outside of the class' methods.
     * 
     * Using the cache for this is significantly faster (+5-10%) than recalculating it on every access of `rotation`,
     * so overall it is still worth the added headache of maintaining a cache.
     * @returns 
     */
    private _isCacheValid(): boolean {
        return (this._rcheck.x == this._matrix[COS_IDX] || this._rcheck.y == this._matrix[SIN_IDX]);
    }

    *[Symbol.iterator](): IterableIterator<number> {
        let i = 0;
        while (i < 9) {
            yield this._matrix[i];
            i++;
        }
    }
}

/**
 * Multiplies two 3x3 matrices and writes the result into `out`.
 * @param a00 
 * @param a01 
 * @param a02 
 * @param a10 
 * @param a11 
 * @param a12 
 * @param a20 
 * @param a21 
 * @param a22 
 * @param b00 
 * @param b01 
 * @param b02 
 * @param b10 
 * @param b11 
 * @param b12 
 * @param b20 
 * @param b21 
 * @param b22 
 * @param out 
 */
function multiplyByValues(
    a00: number, a01: number, a02: number, a10: number, a11: number, a12: number, a20: number, a21: number, a22: number,
    b00: number, b01: number, b02: number, b10: number, b11: number, b12: number, b20: number, b21: number, b22: number,
    out: Float32Array
) {
    out[0] = b00 * a00 + b01 * a10 + b02 * a20;
    out[1] = b00 * a01 + b01 * a11 + b02 * a21;
    out[2] = b00 * a02 + b01 * a12 + b02 * a22;

    out[3] = b10 * a00 + b11 * a10 + b12 * a20;
    out[4] = b10 * a01 + b11 * a11 + b12 * a21;
    out[5] = b10 * a02 + b11 * a12 + b12 * a22;

    out[6] = b20 * a00 + b21 * a10 + b22 * a20;
    out[7] = b20 * a01 + b21 * a11 + b22 * a21;
    out[8] = b20 * a02 + b21 * a12 + b22 * a22;
}

function multiply(a: Float32Array, b: Float32Array, out: Float32Array) {
    const a00 = a[0];
    const a01 = a[1];
    const a02 = a[2];
    const a10 = a[3];
    const a11 = a[4];
    const a12 = a[5];
    const a20 = a[6];
    const a21 = a[7];
    const a22 = a[8];
        
    const b00 = b[0];
    const b01 = b[1];
    const b02 = b[2];
    const b10 = b[3];
    const b11 = b[4];
    const b12 = b[5];
    const b20 = b[6];
    const b21 = b[7];
    const b22 = b[8];

    multiplyByValues(a00, a01, a02, a10, a11, a12, a20, a21, a22, b00, b01, b02, b10, b11, b12, b20, b21, b22, out);
}