import { CoinTxType } from "@/constants/coins";
import {
  getMonthStartVietnamISO,
  getNextMonthYear,
  getStartOfMonthVietnamISO,
} from "@/lib/date";
import { supabase } from "@/lib/supabase/db";

const EXCLUDED_MONTHLY_EARNED_TX_TYPES = [
  CoinTxType.WHEEL_PRIZE,
  CoinTxType.EXCHANGE_REFUND,
  CoinTxType.TOP_RANK_BONUS,
  CoinTxType.TOP_PROGRESS_BONUS,
] as const;

/**
 * Lấy tổng số xu học sinh kiếm được trong tháng hiện tại (theo múi giờ Việt Nam GMT+7)
 * - Khớp 100% quy tắc tính xu học thuật của Bảng xếp hạng tháng
 */
export async function getStudentMonthlyEarnedCoinsServer(
  studentId: string
): Promise<number> {
  const { startOfMonthISO, month, year } = getStartOfMonthVietnamISO();
  const next = getNextMonthYear(month, year);
  const endOfMonthISO = getMonthStartVietnamISO(next.month, next.year);

  const { data, error } = await supabase
    .from("coin_transactions")
    .select("amount, tx_type")
    .eq("user_id", studentId)
    .gte("created_at", startOfMonthISO)
    .lt("created_at", endOfMonthISO)
    .gt("amount", 0);

  if (error || !data) {
    return 0;
  }

  const excludedSet = new Set<string>(EXCLUDED_MONTHLY_EARNED_TX_TYPES);

  let total = 0;
  for (const row of data) {
    if (!excludedSet.has(row.tx_type)) {
      total += Number(row.amount ?? 0);
    }
  }

  return total;
}
