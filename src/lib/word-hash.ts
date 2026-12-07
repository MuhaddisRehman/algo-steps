/** A small, readable hash for lesson keys: the sum of the letter codes, mod the table size. */
export function wordHash(word: string, size: number): number {
    let sum = 0;
    for (const letter of word) sum += letter.charCodeAt(0);
    return sum % size;
}
