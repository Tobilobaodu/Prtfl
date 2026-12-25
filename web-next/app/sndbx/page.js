import { publicClient } from '../../sanity/client'
import { SANDBOX_PROJECTS } from '../../sanity/queries'
import SndbxContent from '../../components/SndbxContent'

export const metadata = {
  title: 'Sandbox',
  description:
    'Self-initiated work by Tobiloba Odu, from an Android theme to an invoice generator and a typeface. Ideas and tools tested without a client brief.',
}

// So changes published in the Studio show without a deploy. Published content
// only (publicClient): a draft must not reach the live list by itself.
export const revalidate = 60

export default async function SndbxPage() {
  const projects = await publicClient.fetch(SANDBOX_PROJECTS)
  return <SndbxContent projects={projects} />
}
