import { IEntityAttribute } from "../Types/Types.js";

/**
 * Tests if an attribute matches the specified tags.
 * @param attr Attribute to test.
 * @param tags List of tags, or tag to check.
 * @param matchAll Wether all tags should be matched, or only at least one. Default is `false`.
 * @returns 
 */
export function attributeHasTags(attr: IEntityAttribute, tags: string[] | string, matchAll?: boolean): boolean {
    if (Array.isArray(tags)) {
        const len = tags.length;
        for (let index = 0; index < len; index++) {
            const tag = tags[index];
            if (matchAll) {
                if (attr.tags.has(tag) === false) {
                    return false;
                }
            }
            else {
                if (attr.tags.has(tag)) {
                    return true;
                }
            }
        }
    }
    else {
        return attr.tags.has(tags);
    }
    if (matchAll) {
        return true;
    }
    return false;
}