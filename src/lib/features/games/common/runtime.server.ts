import dayjs from '#lib/configs/dayjsConfig.ts';

export const now = () => new Date();
export const formatTimestamp = (date: Date) => dayjs.utc(date).format();

export function requireCatalog<T>(catalog: readonly T[]): readonly T[] {
	if (!catalog.length) throw new Error('Game catalog must not be empty');
	return catalog;
}
