import { getTodosData } from "@/server/services/domain";
import { TodosClient } from "@/components/todos/TodosClient";

export const dynamic = "force-dynamic";

/**
 * To-Do List & Verification Center (`/todos`) Server Component.
 */
export default async function TodosPage() {
  const todos = await getTodosData();
  return <TodosClient todos={todos} />;
}
