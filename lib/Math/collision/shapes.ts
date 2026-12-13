import type { ReadonlyVector2D, vector2D } from "../../Types/Types";
import { Transform2D } from "../Transform2D.js";
import { ensureRefVector2ArraySize } from "../Vector2D.js";
import { CollisionShape2D, CollisionShapeKind } from "./collisionShape.js";

/**
 * Defines a circle collision shape. The circle's center is 0,0.
 * 
 * For circles, `resolve` returns an array with two elements:
 * * [0]: vector2 - position
 * * [1]: vector2 - radius
 */
export class CircleShape2D extends CollisionShape2D {
    private _radius: number;
    public get radius(): number {
        return this._radius;
    }
    public set radius(value: number) {
        this._radius = value;
        this._resolverRadius = value;
        this.dispatchEvent("changed", this);
    }

    constructor(radius: number) {
        super();
        this._radius = radius;
        this._resolverRadius = radius;
    }

    get resolverLength(): number {
        return 2;
    }

    get kind(): number {
        return CollisionShapeKind.Circle;
    }

    resolve(transform: Transform2D, out?: vector2D[]): vector2D[] {
        out = ensureRefVector2ArraySize(this.resolverLength, out);
        const cpos = out[0];
        cpos.x = transform.x;
        cpos.y = transform.y;
        const radius = this.radius;
        const cr = out[1];
        cr.x = radius;
        cr.y = radius;
        return out!;
    }
}

/**
 * Defines a rectangle collision shape. The rectangle's center is 0,0.
 */
export class RectShape2D extends CollisionShape2D {
    private _size: vector2D;
    private _halfExents: vector2D;
    
    public get width(): number {
        return this._size.x;
    }
    public get height(): number {
        return this._size.y;
    }

    get kind(): number {
        return CollisionShapeKind.Polygon;
    }

    /**
     * @param size The size of the Rect shape as width, height.
     */
    constructor(size: vector2D) {
        super();
        this._size = size;
        this._halfExents = { x: size.x * 0.5, y: size.y * 0.5 };
        //
        this.setSize(size);
    }

    get resolverLength(): number {
        return 4;
    }

    resolve(transform: Transform2D, out?: vector2D[]): vector2D[] {
        out = ensureRefVector2ArraySize(this.resolverLength, out);
        const hx = this._halfExents.x;
        const hy = this._halfExents.y;
        // TODO: Maybe further optimise this and handle all 4 vertices in one go
        transform.multiplyPointValues(-hx, -hy, out[0]);
        transform.multiplyPointValues(hx, -hy, out[1]);
        transform.multiplyPointValues(hx, hy, out[2]);
        transform.multiplyPointValues(-hx, hy, out[3]);
        return out;
    }

    /**
     * Sets the size of the rectangle.
     * @param size A vector2 with the width and height of the rect.
     */
    setSize(size: ReadonlyVector2D): void
    /**
     * Sets the size of the rectangle.
     * @param width 
     * @param height 
     */
    setSize(width: number, height: number): void
    setSize(a: number | ReadonlyVector2D, b?: number): void {
        const width: number = (typeof a === "number") ? a : a.x;
        const height: number = (typeof a === "number") ? (b! ?? this._size.y) : a.y;
        this._size.x = width;
        this._size.y = height;
        this._halfExents.x = width * 0.5;
        this._halfExents.y = height * 0.5;
        this._calcRectProperties();
        this.dispatchEvent("changed", this);
    }

    setWidth(width: number) {
        this.setSize(width, this._size.y);
    }

    setHeight(height: number) {
        this.setSize(this._size.x, height);
    }

    /**
     * Gets a __copy__ of the rect's size as a vector2D.
     * @returns 
     */
    getSize(): vector2D {
        return { ...this._size };
    }

    /**
     * Calculates the rect's bounding circle's radius.
     */
    private _calcRectProperties() {
        this._resolverRadius = getBoundRadius(this._halfExents.x, this._halfExents.y, 0, 0);
    }
}

/**
 * Defines an arbitrary simple polygon with vertices wound clockwise.
 */
export class PolyShape2D extends CollisionShape2D {
    private _isConvex: boolean = true;
    protected _vertices: Array<vector2D> = [];

    public get convex(): boolean {
        return this._isConvex;
    }

    public get vertexCount(): number {
        return this._vertices.length;
    }

    get kind(): number {
        return CollisionShapeKind.Polygon;
    }

    constructor(vertices: Array<vector2D>) {
        super();
        // Copy the given vertices so if they get reused / modified it wont affect this shape
        for (let index = 0; index < vertices.length; index++) {
            const vertex = vertices[index];
            this._vertices.push({ ...vertex });
        }
        this._calcPolyProperties();
    }

    get resolverLength(): number {
        return this._vertices.length;
    }

    resolve(transform: Transform2D, out?: vector2D[]): vector2D[] {
        const count = this._vertices.length;
        out = ensureRefVector2ArraySize(count, out);
        transform.multiplyPoints(this._vertices, out);
        return out;
    }

    /**
     * Inserts a new vertex to the end of the vertex array.
     */
    addVertex(vertex: ReadonlyVector2D): void
    /**
     * Inserts a new vertex to the position in the vertex array. If the new vertex's index is not already in the array, or isn't immediately following the current last index, it will be changed so no gaps are left in the shape.
     * @param idx 
     */
    addVertex(idx: number, vertex: ReadonlyVector2D): void
    addVertex(idx: number | ReadonlyVector2D, vertex?: ReadonlyVector2D): void {
        let insertIndex = 0;
        let insertVertex: vector2D;
        if (typeof idx === "number") {
            if ((idx === undefined) || (idx > this._vertices.length)) {
                insertIndex = this._vertices.length;
            }
            if (idx < 0) {
                insertIndex = 0;
            }
            insertVertex = vertex ?? { x: 0, y: 0 };
        }
        else {
            insertIndex = this._vertices.length;
            insertVertex = { ...idx };
        }
        this._vertices.splice(insertIndex, 0, insertVertex);
        this._calcPolyProperties();
        this.dispatchEvent("changed", this);
    }

    setVertex(idx: number, vertex: ReadonlyVector2D) {
        if (idx >= this._vertices.length) {
            throw new RangeError(`Index must be within 0 and ${this._vertices.length-1}. Use addVertex to insert items.`);
        }
        const edit = this._vertices[idx];
        edit.x = vertex.x;
        edit.y = vertex.y;
        this._calcPolyProperties();
        this.dispatchEvent("changed", this);
    }

    /**
     * Gets a copy of the given vertex.
     * @param idx 
     * @returns 
     */
    getVertex(idx: number): vector2D {
        if (idx < 0 || idx >= this._vertices.length) {
            throw new RangeError(`Index must be within 0 and ${this._vertices.length-1}`);
        }
        return { ...this._vertices[idx] };
    }

    /**
     * Gets a __copy__ of the polygon's vertices.
     * @returns 
     */
    getVertices(): Array<vector2D> {
        let i = 0;
        let ret: Array<vector2D> = [];
        while (i < this._vertices.length) {
            ret.push({ ...this._vertices[i] });
            i++;
        }
        return ret;
    }

    /**
     * Calculates the polygon's bounding box and whether it's convex or not.
     * @returns 
     */
    private _calcPolyProperties() {
        let sign: boolean = false;
        let minY: number = this._vertices[0].y;
        let maxY: number = minY;
        let minX: number = this._vertices[0].x;
        let maxX: number = minX;
        const count = this._vertices.length;
        for (let i = 0; i < count; i++) {
            // Check if the polygon is convex or concave
            const a = this._vertices[i];
            const b = this._vertices[(i + 1) % this._vertices.length];
            const c = this._vertices[(i + 2) % this._vertices.length];
            const cross = ((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x));
            if (i === 0) {
                sign = (cross < 0);
            }
            else if (sign !== (cross < 0)) {
                // if the signs are not the same for every triplet, the polygon is concave
                this._isConvex = false;
            }
            // Get min and max points to determine the axis aligned bounding box's size.
            if (a.x < minX) {
                minX = a.x;
            }
            if (a.y < minY) {
                minY = a.y;
            }
            if (a.x > maxX) {
                maxX = a.x;
            }
            if (a.y > maxY) {
                maxY = a.y;
            }
        }
        const bbWidth_half: number = Math.abs(maxX - minX) * 0.5;
        const bbHeight_half: number = Math.abs(maxY - minY) * 0.5;
        // The shape's center is the bounding box's center
        this._center.x = minX + bbWidth_half;
        this._center.y = minY + bbHeight_half;
        // Pick whichever size offset it higher for the bounding circle that'll be used for broad phase detection
        this._resolverRadius = getBoundRadius(maxX, maxY, 0, 0);
    }
}

function getBoundRadius(vx: number, vy: number, cx: number, cy: number) {
    const x = (vx - cx);
    const y = (vy - cy);
    return Math.sqrt((x*x) + (y*y));
}