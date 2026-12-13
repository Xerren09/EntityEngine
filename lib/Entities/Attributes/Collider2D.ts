import { attributeHasTags } from "../../Common/Utils.js";
import { circleIntersect, circlePolyIntersect, polyIntersect } from "../../Math/Collision.js";
import { CollisionShape2D, CollisionShapeKind } from "../../Math/collision/collisionShape.js";
import type { IEntityAttribute, vector2D } from "../../Types/Types.js";
import type Entity from "../Entity.js";

/**
 * Checks if two colliders intersect.
 * @param a 
 * @param b 
 * @returns 
 */
function CollisionResolver(a: Collider2D, b: Collider2D): boolean {
    if (b.shape === undefined || a.shape === undefined) {
        return false;
    }

    const a_shape = a.resolve();
    const b_shape = b.resolve();

    let ret: boolean = false;
    if (a.shape.kind === CollisionShapeKind.Polygon && b.shape.kind === CollisionShapeKind.Polygon) {
        ret = polyIntersect(a_shape, b_shape);
    }
    else if (a.shape.kind === CollisionShapeKind.Circle && a.shape.kind === CollisionShapeKind.Circle) {
        ret = circleIntersect(a_shape[0], a_shape[1].x, b_shape[0], b_shape[1].x);
    }
    else {
        // circle and rect
        const circle = a.shape.kind === CollisionShapeKind.Circle ? a_shape : b_shape;
        const rect = a.shape.kind === CollisionShapeKind.Polygon ? a_shape : b_shape;
        ret = circlePolyIntersect(circle[0], circle[1].x, rect);
    }
    return ret;
}

/**
 * Attribute that provides collision detection for a given entity.
 * 
 * Colliders have a {@link CollisionShape2D}, which may be freely re-used between different entities and their colliders.
 */
export class Collider2D implements IEntityAttribute {
    private _resolverCache: vector2D[] = [];
    private _cacheTransform: Float32Array = new Float32Array(9);
    public readonly entity: Entity;
    private _shape: CollisionShape2D;
    /**
     * The collider's shape. It may be the same shape shared across several colliders, but during resolution it'll be projected into the current entity's transform.
     */
    public get shape(): CollisionShape2D {
        return this._shape;
    }
    public set shape(value: CollisionShape2D) {
        this._shape.off("changed", this._resetCache);
        this._shape = value;
        this._shape.on("changed", this._resetCache);
        // Reset cache so it regenerates next resolve
        this._resetCache();
    }

    /**
     * Customs tags used to find this collider easier.
     */
    public tags: Set<string> = new Set();

    constructor(entity: Entity, shape: CollisionShape2D) {
        this.entity = entity;
        this._shape = shape;
    }

    /**
     * Checks if this and the given colliders are intersecting.
     * @param target 
     * @returns 
     */
    isIntersecting(target: Collider2D) {
        if (this === target) {
            return false;
        }
        const shouldResolve = circleIntersect(this.entity.transform, this.shape.resolverRadius, target.entity.transform, target.shape.resolverRadius);
        if (shouldResolve) {
            return CollisionResolver(this, target);
        }
        return false;
    }

    /**
     * Gets the list of collisions between this and the list of colliders.
     * @param colliders 
     * @param targetAttributeTags List of tags to match.
     * @param matchAll Defaults to `true`. If set to `false`, only a single tag needs to match for the collider to be evaluated.
     * @param out (Optional) Array to write the results into. If not given, a new array will be allocated.
     * @returns The list of collisions or if there were none, `undefined`.
     */
    getIntersections(colliders: Collider2D[], targetAttributeTags?: string[] | string, matchAll: boolean = true, out?: Collider2D[]): Collider2D[] | undefined {
        const count = colliders.length;
        const checkTag = targetAttributeTags !== undefined;
        for (let index = 0; index < count; index++) {
            const collider = colliders[index];
            if (checkTag) {
                if (attributeHasTags(collider, targetAttributeTags!, matchAll) === false) {
                    continue;
                }
            }
            if (this.isIntersecting(collider)) {
                if (out === undefined) {
                    out = [];
                }
                out.push(collider);
            }
        }
        return out;
    }

    /**
     * Gets the list of collisions between this and a target entity's colliders.
     * @param target 
     * @param colliderTags List of tags to match.
     * @param matchAll Defaults to `true`. If set to `false`, only a single tag needs to match for the collider to be evaluated.
     * @param out (Optional) Array to write the results into. If not given, a new array will be allocated.
     * @returns The list of collisions or if there were none, `undefined`.
     */
    getEntityIntersections(target: Entity, colliderTags?: string[] | string, matchAll: boolean = true, out?: Collider2D[]): Collider2D[] | undefined {
        const skipTags = !colliderTags || colliderTags.length == 0;
        const count = target.attributes.length
        for (let index = 0; index < count; index++) {
            const attribute = target.attributes[index];
            if (attribute instanceof Collider2D === false) {
                continue;
            }
            if (skipTags === false) {
                const match = attributeHasTags(attribute, colliderTags, matchAll);
                if (match === false) {
                    continue;
                }
            }
            const colliding = this.isIntersecting(attribute);
            if (colliding) {
                out ??= [];
                out.push(attribute);
            }
        }
        return out;
    }

    /**
     * Gets all collisions between two entities.
     * @param self 
     * @param target 
     * @param targetAttributeTags List of tags to match on the target.
     * @param matchAllTarget Defaults to `true`. If set to `false`, only a single tag needs to match for the collider to be evaluated.
     * @param ownAttributeTags List of tags to match on self.
     * @param matchAllOwn Defaults to `true`. If set to `false`, only a single tag needs to match for the collider to be evaluated.
     * @returns A Map of hit colliders on `self` with a Set of collisions. `undefined` if no collisiond were found.
     */
    public static getIntersections(self: Entity, target: Entity, targetAttributeTags?: string[] | string, matchAllTarget: boolean = true, ownAttributeTags?: string[] | string, matchAllOwn: boolean = true): Map<Collider2D, Collider2D[]> | undefined {
        const skipOwnTags = !ownAttributeTags || ownAttributeTags.length == 0;
        const skipTargetTags = !targetAttributeTags || targetAttributeTags.length == 0;
        let targetColliders: Collider2D[];
        if (skipTargetTags) {
            targetColliders = target.attributes.filter(el => el instanceof Collider2D);
        }
        else {
            targetColliders = target.attributes.filter(el => (el instanceof Collider2D) && attributeHasTags(el, targetAttributeTags, matchAllTarget)) as Collider2D[];
        }
        if (targetColliders.length === 0) {
            return;
        }
        let ret: Map<Collider2D, Collider2D[]> | undefined;
        const count = self.attributes.length
        for (let index = 0; index < count; index++) {
            const ownAttribute = self.attributes[index];
            if (ownAttribute instanceof Collider2D === false) {
                continue;
            }
            if (skipOwnTags === false) {
                const match = attributeHasTags(ownAttribute, ownAttributeTags, matchAllOwn);
                if (match === false) {
                    continue;
                }
            }
            const collisions = ownAttribute.getIntersections(targetColliders);
            if (collisions) {
                ret ??= new Map();
                ret.set(ownAttribute, collisions);
            }
        }
        return ret;
    }

    /**
     * Resolves the collision shape and returns it in the entity's space.
     * @returns An array of vertices if the shape is a polygon. In case of a circle, the first index is the origin, the second is the radius as a vector2.
     */
    resolve(): Array<vector2D> {
        const transform = this.entity.transform;
        if (transform.equalsArray(this._cacheTransform)) {
            // Return cached resolve if the transform didn't change
            return this._resolverCache;
        }
        this.shape.resolve(transform, this._resolverCache);
        // Cache the result and transform its valid for
        this._cacheTransform.set(transform.matrix);
        return this._resolverCache;
    }

    onTransformChange() {
        return;
    }

    protected _resetCache = () => {
        this._cacheTransform.set([0, 0, 0, 0, 0, 0, 0, 0, 0]);
    }

}