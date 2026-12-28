import { ButtonLink } from "../ui/button-link";
import { CheckTotal } from "./check-total";

const sampleTotal = "144.10";

export default function Home() {
  return (
    <div className="mx-auto box-content max-w-[66rem] px-[clamp(1.25rem,6vw,5rem)]">
      <header className="flex items-center justify-between border-b border-border py-4">
        <span className="flex items-center gap-2 text-xl font-[650] tracking-tighter">
          <span
            aria-hidden="true"
            className="size-8 bg-[url('./icon.svg')] bg-contain dark:invert"
          />
          WhoHad
        </span>
        <ButtonLink variant="ghost" href="https://github.com/jamestkelly/whohad">
          GitHub <span aria-hidden="true">↗</span>
        </ButtonLink>
      </header>
      <main className="grid items-center gap-12 py-[clamp(3rem,10vh,7rem)] md:grid-cols-2">
        <div>
          <h1 className="text-[clamp(3rem,8vw,6rem)] leading-none font-semibold tracking-[-0.075em]">
            Who had
            <br />
            the squid?
          </h1>
          <p className="mt-6 mb-8 max-w-sm text-lg leading-normal text-muted-foreground">
            Split dinner by dish or divide it evenly. Everyone sees their share, right down to the
            Sunday surcharge.
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <ButtonLink variant="primary" href="/split">
              Split a bill <span aria-hidden="true">→</span>
            </ButtonLink>
            <ButtonLink variant="ghost" href="https://github.com/users/jamestkelly/projects/5">
              View roadmap <span aria-hidden="true">↗</span>
            </ButtonLink>
          </div>
        </div>
        <section
          aria-label="Example bill split"
          className="bg-[radial-gradient(var(--color-border)_1px,transparent_1px)] bg-size-[14px_14px] bg-center px-3 py-12"
        >
          <div className="mx-auto max-w-[20.125rem] rounded-lg border border-border bg-background p-[clamp(1rem,4vw,2rem)] font-mono text-sm leading-[1.6] tabular-nums shadow-raised">
            <h2 className="text-base leading-[1.6] font-bold">Dinner for four</h2>
            <p className="text-xs leading-[1.6] text-muted-foreground">Sample split · AUD</p>
            <dl className="my-5 grid grid-cols-[1fr_auto] gap-3 border-y border-dashed border-border py-5 [&_dd]:text-right">
              <dt>Alex</dt>
              <dd>$44.00</dd>
              <dt>Sam</dt>
              <dd>$36.30</dd>
              <dt>Jo</dt>
              <dd>$28.60</dd>
              <dt>Kit</dt>
              <dd>$35.20</dd>
            </dl>
            <div className="flex justify-between text-lg leading-[1.6] font-semibold">
              Total <span>${sampleTotal}</span>
            </div>
            <small className="text-xs leading-[1.6] text-muted-foreground">
              Includes 10% Sunday surcharge
            </small>
            <CheckTotal total={sampleTotal} />
          </div>
        </section>
      </main>
    </div>
  );
}
