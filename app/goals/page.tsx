import { getGoals } from '@/lib/goals'
import { GoalList } from '@/components/goals/GoalList'

export default function GoalsPage() {
  const goals = getGoals()
  return (
    <div className="border border-hud-border rounded p-6 bg-hud-surface">
      <GoalList goals={goals} />
    </div>
  )
}
