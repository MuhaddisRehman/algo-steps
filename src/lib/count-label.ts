/** "1 look", "3 looks". Pass the plural when adding "s" is wrong ("try", "tries"). */
export function countLabel(count: number, singular: string, plural = `${singular}s`): string {
    return `${count} ${count === 1 ? singular : plural}`;
}
