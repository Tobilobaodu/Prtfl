import { publicClient } from '../sanity/client'
import { HOME_PROJECTS } from '../sanity/queries'
import Layout from '../components/Layout'
import HomeProjects from '../components/HomeProjects'

// No title: the root layout's default is the site name, which is what the
// home page should read as. 'Home' alone rendered as "Home | Tobiloba Odu".
export const metadata = {
  description:
    'Product designer Tobiloba Odu turns complex digital journeys into simple, useful experiences. Seven years across start-ups and financial services.',
}

// So changes published in the Studio show without a deploy. Published content
// only (publicClient): a draft must not reach the live list by itself.
export const revalidate = 60

/**
 * Server component. It fetches on the server and hands plain data to a client
 * child, which is the pattern the whole port follows: data stays on the server,
 * `'use client'` lives on the interactive leaf.
 *
 * The equivalent Gatsby file combined the page query, the markup and the
 * useState for the hover reel and the locked-project modal into one module,
 * which is why every byte of it shipped to the browser.
 */
export default async function HomePage() {
  const projects = await publicClient.fetch(HOME_PROJECTS)

  // Layout supplies the <main> element, matching the Gatsby structure — pages
  // must not add their own or the document ends up with nested <main>.
  return (
    <Layout>
      <HomeProjects projects={projects} />
    </Layout>
  )
}
