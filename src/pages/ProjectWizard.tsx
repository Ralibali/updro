import { useLocation } from '@/lib/router-compat'
import ProjectWizardV2 from './ProjectWizardV2'

export default function ProjectWizard() {
  const { key, state } = useLocation()
  return <ProjectWizardV2 key={state?.receipt?.entryKey || key} />
}
