import { expect, it, vi } from 'vitest';
import { ListAdminLogsService } from '#lib/features/admin-logs/list/service.server.ts';
import { RecordLogService } from '#lib/features/admin-logs/record/service.server.ts';
import { logsInputSchema } from '#lib/features/admin-logs/list/input-schema.server.ts';
import { createLogsRepository } from '#lib/features/admin-logs/repositories/logs.prisma.server.ts';
import type { PrismaClient } from '#lib/server/generated/prisma/client.ts';

it.each([
	[{}, 31, null],
	[{ limit: '3', afterId: '52' }, 4, 52],
	[{ limit: 999, afterId: -1 }, 101, null],
	[{ limit: 0, afterId: 'NaN' }, 31, null],
	[{ limit: 1.5, afterId: 1.5 }, 31, null]
])('normalizes pagination %j before querying', async (input, take, cursor) => {
	const list = vi.fn(async () => []);
	await expect(new ListAdminLogsService({ list }).execute(input)).resolves.toEqual({
		items: [],
		nextCursor: null,
		hasMore: false
	});
	expect(list).toHaveBeenCalledWith(take, cursor);
});

it('uses lookahead without returning it and serializes dates', async () => {
	const date = new Date('2026-10-18T12:34:56Z');
	const list = vi.fn(async () =>
		[9, 8, 7].map((id) => ({ id, createdAt: date, event: 'selection', message: 'Selected answer' }))
	);
	const page = await new ListAdminLogsService({ list }).execute({ limit: 2 });
	expect(page).toEqual({
		items: [9, 8].map((id) => ({
			id,
			createdAt: date.toISOString(),
			event: 'selection',
			message: 'Selected answer'
		})),
		nextCursor: 8,
		hasMore: true
	});
});

it('keeps descending exclusive ID pagination in the adapter', async () => {
	const findMany = vi.fn(async () => []);
	const repo = createLogsRepository({ logs: { findMany } } as unknown as Pick<
		PrismaClient,
		'logs'
	>);
	await repo.list(31, 80);
	expect(findMany).toHaveBeenCalledWith({
		where: { id: { lt: 80 } },
		orderBy: { id: 'desc' },
		take: 31
	});
});

it('records the original event and message with an injected timestamp', async () => {
	const createdAt = new Date('2026-10-18Z');
	const create = vi.fn();
	await new RecordLogService({ repo: { create }, now: () => createdAt, onError: vi.fn() }).execute({
		event: 'Cosmetic selected',
		message: 'Selected Team Captain'
	});
	expect(create).toHaveBeenCalledWith({
		createdAt,
		event: 'Cosmetic selected',
		message: 'Selected Team Captain'
	});
});

it('contains rejected logging promises and reporter failures', async () => {
	const failure = new Error('offline');
	const onError = vi.fn(() => {
		throw new Error('reporter offline');
	});
	const service = new RecordLogService({
		repo: {
			create: async () => {
				throw failure;
			}
		},
		now: () => new Date('2026-10-18Z'),
		onError
	});
	await expect(
		service.execute({ event: 'selection', message: 'Selected answer' })
	).resolves.toBeUndefined();
	expect(onError).toHaveBeenCalledWith(failure);
});

it('validates the remote pagination shape without bypassing service normalization', () => {
	expect(logsInputSchema['~standard'].validate({ limit: '-1', afterId: null })).toEqual({
		value: { limit: '-1', afterId: null }
	});
	for (const input of [null, [], 'logs', { limit: {} }, { afterId: true }, { table: 'logs' }]) {
		expect(logsInputSchema['~standard'].validate(input)).toHaveProperty('issues');
	}
});
