import { getBudgetData } from "@/server/services/domain";
import { BudgetClient } from "@/components/budget/BudgetClient";

export const dynamic = "force-dynamic";

/**
 * Budget & Scenario Tracker (`/budget`) Server Component.
 */
export default async function BudgetPage() {
  const data = await getBudgetData();
  return <BudgetClient data={data} />;
}
