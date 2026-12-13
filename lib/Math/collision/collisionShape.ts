import { EventEmitter } from "../../Common/Events.js";
import type { ReadonlyVector2D, vector2D } from "../../Types/Types";
import type { Transform2D } from "../Transform2D.js";

/**
 * IDs used by collision resolvers to efficiently match `CollisionShape`s with the appropriate algorithms.
 * 
 * *Note: you can use this object to reverse lookup IDs, but when values are used they will be independently inlined.*
 */
export const enum CollisionShapeKind {
    Polygon = 1,
    Circle = 2
}

type CollisionShapeEvents = {
    "changed": (shape: CollisionShape2D) => void
}

/**
 * Defines an arbitrary shape with basic collision properties. Custom shapes should inherit from this class.
 */
export abstract class CollisionShape2D extends EventEmitter<CollisionShapeEvents> {
    protected _center: vector2D = { x: 0, y: 0 };
    /*
    Using bounding circle is more efficient as it ignores the contained's shape's rotation. 
    With AABBs the bounding box would have to be recalculated every time the shape is rotated, which essentially means
    resolving a rect (at worst case scenario every frame), at which point for simple shapes we're doing resolution twice.

    Bounding circle can be updated just once when the shape changes, and very efficiently for rects and circles.
    */
    protected _resolverRadius: number = 0;

    /**
     * The center position of the shape.
     * 
     * *Creates a new vector2.*
     */
    public get center(): vector2D {
        return { x: this._center.x, y: this._center.y };
    }

    /**
     * X coordinate of the shape's centre.
     */
    public get centerX(): number {
        return this._center.x;
    }
    /**
     * Y coordinate of the shape's centre.
     */
    public get centerY(): number {
        return this._center.y;
    }
    /**
     * Radius of the shape's bounding circle.
     */
    public get resolverRadius(): number {
        return this._resolverRadius;
    }
    
    /**
     * The expected length of the vector2[] array returned by {@link resolve}.
     */
    abstract get resolverLength(): number;

    /**
     * The kind of shape this CollisionShape represents. This is used to more efficiently determine what collision checking algorithm to use.
     */
    abstract get kind(): number;

    /**
     * Projects the shape with the given center position and rotation.
     * @param position The position to use as the center of the shape.
     * @param rotation Rotation angle in radians.
     * @param out Array to write the results into.
     * @returns `refArr` if given, or a new array if undefined.
     */
    abstract resolve(transform: Transform2D, out?: vector2D[]): vector2D[];
}