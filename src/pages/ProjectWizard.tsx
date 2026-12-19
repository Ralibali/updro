import { useLocation } from '@/lib/router-compat'
import ProjectWizardV2 from './ProjectWizardV2'

export default function ProjectWizard() {
  const { key, state } = useLocation()
  const receipt = (state as { receipt?: { entryKey?: string } } | null)?.receipt
  return <ProjectWizardV2 key={receipt?.entryKey || key} />
}
