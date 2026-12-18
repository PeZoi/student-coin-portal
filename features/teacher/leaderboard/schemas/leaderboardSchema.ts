import { z } from "zod";

const classIdScopeSchema = z.string().trim().min(1, "Mã lớp học không hợp lệ.");

export const leaderboardQuerySchema = z.object({
  classId: classIdScopeSchema.optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2020).max(2100).optional(),
});

export type ValidatedLeaderboardQuery = z.infer<typeof leaderboardQuerySchema>;

export const closeLeaderboardBodySchema = z.object({
  classId: classIdScopeSchema,
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2020).max(2100),
});

export type ValidatedCloseLeaderboardBody = z.infer<
  typeof closeLeaderboardBodySchema
>;

