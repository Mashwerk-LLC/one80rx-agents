import { DISCLAIMER, ELIGIBILITY_URL, LEARN_URL, MAIN_SITE_URL } from "@/lib/constants";
import { TOOLS } from "@/lib/tool-catalog";

const links = [
  { href: ELIGIBILITY_URL, label: "Check eligibility", detail: "one80rx.com/eligibility" },
  { href: LEARN_URL, label: "One80Rx Learn", detail: "Educational guides" },
  { href: MAIN_SITE_URL, label: "One80Rx", detail: "Main site, run separately" },
  { href: "/openapi.json", label: "OpenAPI", detail: "REST contract" },
  { href: "/llms.txt", label: "llms.txt", detail: "Agent discovery file" },
  { href: "/llms-full.txt", label: "llms-full.txt", detail: "Expanded agent index" },
  { href: "/mcp/server-card", label: "MCP server card", detail: "Streamable HTTP at /mcp" },
  { href: "/.well-known/agent-card.json", label: "Agent card", detail: "A2A discovery document" },
];

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 py-10 sm:px-8 sm:py-16">
      <header className="border-b border-line pb-8">
        <p className="font-sans text-xs font-medium tracking-[0.16em] text-muted uppercase">
          agents.one80rx.com
        </p>
        <h1 className="mt-3 max-w-3xl font-serif text-4xl leading-tight tracking-tight sm:text-6xl">
          Public facts for agents. A clinician still decides.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-muted">
          This is a read-only API and remote MCP server for One80Rx. It describes
          medications by their generic names, how a request is reviewed, and
          educational guides from One80Rx Learn. It does not collect health
          information, store answers, or take payment.
        </p>
      </header>

      <div className="grid gap-12 py-10 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <main className="space-y-10">
          <section>
            <h2 className="font-serif text-2xl">What an agent can do</h2>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {TOOLS.map((tool) => (
                <li key={tool.name} className="py-4">
                  <p className="font-mono text-sm text-accent">{tool.name}</p>
                  <p className="mt-1 text-sm leading-6 text-muted">{tool.description}</p>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
            <h2 className="font-serif text-2xl">What this host will not do</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-muted">
              <li>It does not say whether a person qualifies for a medication.</li>
              <li>It lists the 50 states where One80Rx operates. DC and US territories are confirmed in the intake.</li>
              <li>It does not quote prices or brand names.</li>
              <li>It is not the patient portal at one80rx.com.</li>
            </ul>
            <p className="mt-4 text-sm leading-6">{DISCLAIMER}</p>
          </section>
        </main>
        <aside className="space-y-3 lg:pt-1">
          <h2 className="font-sans text-xs font-medium tracking-[0.16em] text-muted uppercase">
            Links
          </h2>
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="block rounded-xl border border-line bg-card px-4 py-3 transition-colors hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className="block text-sm font-medium">{link.label}</span>
              <span className="mt-1 block text-xs text-muted">{link.detail}</span>
            </a>
          ))}
        </aside>
      </div>
    </div>
  );
}
